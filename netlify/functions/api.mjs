import { randomUUID, createHmac, timingSafeEqual } from "node:crypto";
import { getDatabase } from "@netlify/database";
import { JOBS } from "../../src/jobs.js";

const COOKIE = "startjobs_session";
const SESSION_TTL = 60 * 60 * 24 * 30;
const ROOMS = new Set(["geral","primeiro-emprego","administrativo","atendimento","tecnologia","logistica"]);
const db = () => getDatabase();

function sign(value) {
  const secret = process.env.STARTJOBS_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("STARTJOBS_SESSION_SECRET precisa ter pelo menos 32 caracteres.");
  return createHmac("sha256", secret).update(value).digest("hex");
}
function readSession(req) {
  const raw = req.headers.get("cookie") || "";
  const token = raw.split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!token) return null;
  let decoded; try { decoded=decodeURIComponent(token); } catch { return null; }
  const [id, expires, signature] = decoded.split(".");
  if (!id || !expires || !signature || !/^\d+$/.test(expires) || Number(expires) <= Date.now()) return null;
  const expected = Buffer.from(sign(id + "." + expires), "hex");
  let supplied;
  try { supplied = Buffer.from(signature, "hex"); } catch { return null; }
  return supplied.length === expected.length && timingSafeEqual(supplied, expected) ? id : null;
}
function cookie(id) {
  const expires = String(Date.now() + SESSION_TTL * 1000);
  const secure = process.env.CONTEXT === "dev" ? "" : "; Secure";
  return `${COOKIE}=${encodeURIComponent(id + "." + expires + "." + sign(id + "." + expires))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL}${secure}`;
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type":"application/json; charset=utf-8", "cache-control":"no-store", ...headers } });
}
async function requireUser(req) {
  const userId = readSession(req);
  if (!userId) return null;
  await db().sql`insert into startjobs_users (id) values (${userId}::uuid)
    on conflict (id) do update set last_seen_at = now()`;
  return userId;
}
async function body(req) {
  const raw = await req.text();
  if (raw.length > 200_000) throw new Error("Requisição muito grande.");
  try { return raw ? JSON.parse(raw) : {}; } catch { throw new Error("Formato de dados inválido."); }
}
async function rateLimit(userId, route, max = 20, windowSeconds = 60) {
  const rows = await db().sql`insert into api_rate_limits (user_id,route,window_started_at,request_count)
    values (${userId}::uuid,${route},now(),1)
    on conflict (user_id,route) do update set
      request_count = case when api_rate_limits.window_started_at < now() - make_interval(secs => ${windowSeconds}) then 1 else api_rate_limits.request_count + 1 end,
      window_started_at = case when api_rate_limits.window_started_at < now() - make_interval(secs => ${windowSeconds}) then now() else api_rate_limits.window_started_at end
    returning request_count`;
  return Number(rows[0]?.request_count || 0) <= max;
}
function ageFromBirthDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0,10) !== value) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - date.getUTCFullYear();
  if (now.getUTCMonth() < date.getUTCMonth() || (now.getUTCMonth() === date.getUTCMonth() && now.getUTCDate() < date.getUTCDate())) age--;
  return age;
}
function sameOrigin(req, url) {
  const origin = req.headers.get("origin");
  if (origin) { try { if (new URL(origin).origin !== url.origin) return false; } catch { return false; } }
  return req.headers.get("sec-fetch-site") !== "cross-site";
}
async function createNotification(userId, kind, title, message, link = "") {
  return db().sql`insert into user_notifications (user_id,kind,title,message,link)
    values (${userId}::uuid,${kind},${title},${message},${link})`;
}

function validText(value, max, min = 1) {
  return typeof value === "string" && value.trim().length >= min && value.trim().length <= max;
}

export default async (req) => {
  try {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/api\/?/, "");
    const method = req.method.toUpperCase();

    if (path === "session" && method === "GET") {
      const current = readSession(req);
      const userId = current || randomUUID();
      await db().sql`insert into startjobs_users (id) values (${userId}::uuid)
        on conflict (id) do update set last_seen_at = now()`;
      return json({ userId }, 200, current ? {} : { "set-cookie":cookie(userId) });
    }

    const userId = await requireUser(req);
    if (!userId) return json({ error:"Sessão inválida. Atualize a página e tente novamente." }, 401);
    if (!["GET","HEAD","OPTIONS"].includes(method) && !sameOrigin(req,url)) return json({error:"Origem da requisição não autorizada."},403);

    if (path === "jobs" && method === "GET") {
      const seedState = await db().sql`select count(*)::int as count from job_catalog where source='demo'`;
      if (Number(seedState[0]?.count || 0) === 0) {
        for (const job of JOBS) {
          await db().sql`insert into job_catalog (id,payload,source,published)
            values (${job.id},${JSON.stringify(job)}::jsonb,'demo',true)
            on conflict (id) do nothing`;
        }
      }
      const demos = await db().sql`select payload from job_catalog where published=true order by created_at asc`;
      const companyRows = await db().sql`select cj.id,cj.payload,cp.company_name from company_jobs cj
        join company_profiles cp on cp.id=cj.company_id
        where cj.status='published' and cp.status='verified' and (cj.expires_at is null or cj.expires_at>now())
        order by cj.created_at desc`;
      return json([
        ...companyRows.map(row=>({...row.payload,id:row.id,company:row.company_name,source:"company",applicationEnabled:true,companyVerified:true})),
        ...demos.map(row=>({...row.payload,source:"demo",applicationEnabled:false}))
      ]);
    }

    if (path === "data" && method === "GET") {
      const rows = await db().sql`select profile, saved_jobs, applications, academy_progress, resumes
        from candidate_workspaces where user_id = ${userId}::uuid limit 1`;
      const row = rows[0];
      if (!row) return json({});
      return json({
        profile:row.profile ?? null,
        savedJobs:row.saved_jobs ?? [],
        applications:row.applications ?? [],
        completedCourses:row.academy_progress ?? [],
        resumes:row.resumes ?? []
      });
    }

    if (path === "data" && method === "DELETE") {
      if (!await rateLimit(userId,"data-delete",3,3600)) return json({error:"Limite de exclusões atingido. Tente mais tarde."},429);
      await db().sql`delete from candidate_workspaces where user_id = ${userId}::uuid`;
      await db().sql`delete from job_applications where candidate_user_id = ${userId}::uuid`;
      await db().sql`delete from user_notifications where user_id = ${userId}::uuid`;
      await db().sql`delete from company_profiles where user_id = ${userId}::uuid`;
      await db().sql`delete from employer_job_drafts where user_id = ${userId}::uuid`;
      await db().sql`delete from chat_messages where user_id = ${userId}::uuid`;
      await db().sql`delete from chat_presence where user_id = ${userId}::uuid`;
      await db().sql`delete from api_rate_limits where user_id = ${userId}::uuid`;
      return json({ ok:true });
    }

    if (path === "data" && method === "PUT") {
      if (!await rateLimit(userId,"workspace-write",30,60)) return json({error:"Muitas atualizações. Aguarde um instante."},429);
      const value = await body(req);
      const profile = value.profile ?? null;
      const savedJobs = Array.isArray(value.savedJobs) ? value.savedJobs.slice(0,500) : [];
      const applications = Array.isArray(value.applications) ? value.applications.slice(0,500) : [];
      const completedCourses = Array.isArray(value.completedCourses) ? value.completedCourses.slice(0,200) : [];
      const resumes = Array.isArray(value.resumes) ? value.resumes.slice(0,20) : [];
      await db().sql`insert into candidate_workspaces
        (user_id, profile, saved_jobs, applications, academy_progress, resumes, updated_at)
        values (${userId}::uuid, ${JSON.stringify(profile)}::jsonb, ${JSON.stringify(savedJobs)}::jsonb,
          ${JSON.stringify(applications)}::jsonb, ${JSON.stringify(completedCourses)}::jsonb,
          ${JSON.stringify(resumes)}::jsonb, now())
        on conflict (user_id) do update set profile=excluded.profile, saved_jobs=excluded.saved_jobs,
          applications=excluded.applications, academy_progress=excluded.academy_progress,
          resumes=excluded.resumes, updated_at=now()`;
      return json({ ok:true });
    }

    if (path === "applications" && method === "GET") {
      const rows = await db().sql`select a.id,a.status,a.history,a.created_at,j.payload,j.id as job_id,cp.company_name
        from job_applications a join company_jobs j on j.id=a.job_id join company_profiles cp on cp.id=j.company_id
        where a.candidate_user_id=${userId}::uuid order by a.created_at desc`;
      return json(rows.map(row=>({id:row.id,jobId:row.job_id,status:row.status,history:row.history,
        date:new Date(row.created_at).toLocaleDateString("pt-BR"),createdAt:row.created_at,
        job:{...row.payload,company:row.company_name,id:row.job_id}})));
    }
    if (path === "applications" && method === "POST") {
      if (!await rateLimit(userId,"application-create",8,3600)) return json({error:"Você atingiu o limite de candidaturas por enquanto."},429);
      const value=await body(req);
      if (!validText(value.jobId,36) || !/^[0-9a-f-]{36}$/i.test(value.jobId)) return json({error:"Vaga inválida."},400);
      const profiles=await db().sql`select profile from candidate_workspaces where user_id=${userId}::uuid`;
      const profile=profiles[0]?.profile;
      if (!profile?.consent || !validText(profile?.fullName,120) || !validText(profile?.email,254) || !/^\S+@\S+\.\S+$/.test(profile.email)) return json({error:"Complete seu perfil, informe um e-mail válido e aceite o aviso de privacidade antes de se candidatar."},403);
      const age=ageFromBirthDate(profile.birthDate);
      if (age===null || age<14 || age>100) return json({error:"Confira sua data de nascimento no perfil."},403);
      const jobs=await db().sql`select cj.id,cj.payload,cp.user_id as employer_user_id
        from company_jobs cj join company_profiles cp on cp.id=cj.company_id
        where cj.id=${value.jobId}::uuid and cj.status='published' and cp.status='verified'
          and (cj.expires_at is null or cj.expires_at>now())`;
      const job=jobs[0];
      if (!job) return json({error:"Esta vaga não está publicada ou não aceita candidaturas."},404);
      if (age<Number(job.payload.ageMin||18) || age>Number(job.payload.ageMax||99) ||
          (age<18 && job.payload.contract!=="Jovem Aprendiz")) return json({error:"Esta oportunidade não é compatível com sua faixa etária."},403);
      const history=[{status:"Enviada",at:new Date().toISOString(),by:"candidate"}];
      const inserted=await db().sql`insert into job_applications (job_id,candidate_user_id,status,history)
        values (${job.id}::uuid,${userId}::uuid,'Enviada',${JSON.stringify(history)}::jsonb)
        on conflict (job_id,candidate_user_id) do nothing returning id,status,history,created_at`;
      if (!inserted.length) return json({error:"Você já se candidatou a esta vaga."},409);
      await createNotification(job.employer_user_id,"new_application","Nova candidatura recebida",
        profile.fullName+" se candidatou para "+job.payload.title,"/empresas");
      return json({id:inserted[0].id,jobId:job.id,status:inserted[0].status,history:inserted[0].history,
        date:new Date(inserted[0].created_at).toLocaleDateString("pt-BR"),createdAt:inserted[0].created_at,
        job:{...job.payload,id:job.id}},201);
    }

    if (path === "applications/withdraw" && method === "POST") {
      if (!await rateLimit(userId,"application-withdraw",10,3600)) return json({error:"Limite de cancelamentos atingido."},429);
      const value=await body(req);
      if (!validText(value.id,36) || !/^[0-9a-f-]{36}$/i.test(value.id)) return json({error:"Candidatura inválida."},400);
      const owned=await db().sql`select a.id,a.status,cp.user_id as employer_user_id,j.payload
        from job_applications a join company_jobs j on j.id=a.job_id
        join company_profiles cp on cp.id=j.company_id
        where a.id=${value.id}::uuid and a.candidate_user_id=${userId}::uuid`;
      if (!owned.length || !["Enviada","Em análise"].includes(owned[0].status))
        return json({error:"Esta candidatura não pode mais ser cancelada."},409);
      const updated=await db().sql`update job_applications set status='Cancelada',
        history=history || jsonb_build_array(jsonb_build_object('status','Cancelada','at',now(),'by','candidate')),
        updated_at=now() where id=${value.id}::uuid and candidate_user_id=${userId}::uuid and status in ('Enviada','Em análise')
        returning id,status,history`;
      if(!updated.length) return json({error:"A candidatura foi alterada em outra sessão. Atualize a página."},409);
      await createNotification(owned[0].employer_user_id,"application_withdrawn","Candidatura cancelada",
        "O candidato cancelou a candidatura para "+owned[0].payload.title,"/empresas");
      return json(updated[0]);
    }

    if (path === "notifications" && method === "GET") {
      const rows=await db().sql`select id,kind,title,message,link,read_at,created_at
        from user_notifications where user_id=${userId}::uuid order by created_at desc limit 100`;
      return json(rows);
    }
    if (path === "notifications/read" && method === "POST") {
      if (!await rateLimit(userId,"notification-read",60,60)) return json({error:"Muitas atualizações. Aguarde."},429);
      const value=await body(req);
      if (value.all===true) await db().sql`update user_notifications set read_at=now() where user_id=${userId}::uuid and read_at is null`;
      else if (validText(value.id,36) && /^[0-9a-f-]{36}$/i.test(value.id))
        await db().sql`update user_notifications set read_at=now() where id=${value.id}::uuid and user_id=${userId}::uuid`;
      else return json({error:"Notificação inválida."},400);
      return json({ok:true});
    }

    if (path === "employer/profile" && method === "GET") {
      const rows=await db().sql`select company_name,contact_name,contact_email,website,city,description,status,created_at
        from company_profiles where user_id=${userId}::uuid`;
      return json(rows[0]||null);
    }
    if (path === "employer/profile" && method === "POST") {
      if (!await rateLimit(userId,"employer-profile",5,3600)) return json({error:"Limite de alterações do cadastro empresarial atingido."},429);
      const value=await body(req);
      if (![["companyName",120],["contactName",100],["contactEmail",254],["city",100]].every(([key,max])=>validText(value[key],max,2)))
        return json({error:"Preencha os dados empresariais obrigatórios."},400);
      if (!/^\S+@\S+\.\S+$/.test(value.contactEmail)) return json({error:"E-mail de contato inválido."},400);
      if (value.website) { try { const site=new URL(value.website); if (site.protocol!=="https:") throw new Error(); } catch { return json({error:"Informe um endereço de site válido com HTTPS."},400); } }
      const rows=await db().sql`insert into company_profiles
        (user_id,company_name,contact_name,contact_email,website,city,description)
        values (${userId}::uuid,${value.companyName.trim()},${value.contactName.trim()},${value.contactEmail.trim().toLowerCase()},
          ${String(value.website||"").trim().slice(0,200)},${value.city.trim()},${String(value.description||"").trim().slice(0,1000)})
        on conflict (user_id) do update set company_name=excluded.company_name,contact_name=excluded.contact_name,
          contact_email=excluded.contact_email,website=excluded.website,city=excluded.city,description=excluded.description,status='pending_verification',updated_at=now()
        returning company_name,contact_name,contact_email,website,city,description,status,created_at`;
      return json(rows[0]);
    }
    if (path === "employer/jobs" && method === "GET") {
      const rows=await db().sql`select cj.id,cj.payload,cj.status,cj.created_at,cj.expires_at
        from company_jobs cj join company_profiles cp on cp.id=cj.company_id
        where cp.user_id=${userId}::uuid order by cj.created_at desc`;
      return json(rows.map(row=>({...row.payload,id:row.id,status:row.status,createdAt:row.created_at,expiresAt:row.expires_at})));
    }
    if (path === "employer/jobs" && method === "POST") {
      if (!await rateLimit(userId,"employer-job-create",10,3600)) return json({error:"Limite de criação de vagas atingido."},429);
      const value=await body(req);
      const companies=await db().sql`select id,status,company_name from company_profiles where user_id=${userId}::uuid`;
      const company=companies[0];
      if (!company) return json({error:"Cadastre a empresa antes de criar uma vaga."},403);
      if (![["title",100],["city",100],["description",3000],["salary",100]].every(([key,max])=>validText(value[key],max)))
        return json({error:"Preencha cargo, cidade, descrição e remuneração."},400);
      if (!["Presencial","Híbrido","Remoto"].includes(value.mode) ||
          !["Jovem Aprendiz","Estágio","CLT","Temporário"].includes(value.contract))
        return json({error:"Modalidade ou contrato inválido."},400);
      const ageMin=value.contract==="Jovem Aprendiz"?14:18;
      const ageMax=99;
      const initials=company.company_name.split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase();
      const payload={title:value.title.trim(),company:company.company_name,initials,color:"#eaf0ff",type:value.contract,
        category:String(value.category||"Outras oportunidades").slice(0,50),contract:value.contract,salary:value.salary.trim(),
        city:value.city.trim(),mode:value.mode,ageMin,ageMax,education:Number(value.education)||0,
        interests:Array.isArray(value.interests)?value.interests.slice(0,12):["Outras oportunidades"],
        schedule:Array.isArray(value.schedule)?value.schedule.slice(0,8):["Horário comercial"],
        description:value.description.trim(),tags:["Empresa cadastrada"],source:"company"};
      const status=company.status==="verified"?"pending_review":"draft";
      const rows=await db().sql`insert into company_jobs (company_id,payload,status)
        values (${company.id}::uuid,${JSON.stringify(payload)}::jsonb,${status})
        returning id,status,created_at`;
      return json({...payload,id:rows[0].id,status:rows[0].status,createdAt:rows[0].created_at},201);
    }
    if (path === "employer/jobs/status" && method === "POST") {
      if (!await rateLimit(userId,"employer-job-pause",30,3600)) return json({error:"Limite de ações de vaga atingido."},429);
      const value=await body(req);
      if (!validText(value.id,36) || !/^[0-9a-f-]{36}$/i.test(value.id) || value.status!=="paused")
        return json({error:"Ação inválida."},400);
      const rows=await db().sql`update company_jobs cj set status='paused',updated_at=now()
        from company_profiles cp where cj.company_id=cp.id and cp.user_id=${userId}::uuid
          and cj.id=${value.id}::uuid and cj.status='published' returning cj.id`;
      if (!rows.length) return json({error:"Somente vagas publicadas da sua empresa podem ser pausadas."},404);
      return json({ok:true,status:"paused"});
    }
    if (path === "employer/jobs" && method === "DELETE") {
      if (!await rateLimit(userId,"employer-job-delete",20,3600)) return json({error:"Limite de exclusões de vaga atingido."},429);
      const id=url.searchParams.get("id");
      if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return json({error:"ID da vaga inválido."},400);
      const rows=await db().sql`delete from company_jobs cj using company_profiles cp
        where cj.company_id=cp.id and cp.user_id=${userId}::uuid and cj.id=${id}::uuid
          and cj.status<>'published' returning cj.id`;
      if (!rows.length) return json({error:"Vaga não encontrada ou ainda publicada. Pause-a antes de removê-la."},409);
      return json({ok:true});
    }

    if (path === "employer/applications" && method === "GET") {
      const companies=await db().sql`select id,status from company_profiles where user_id=${userId}::uuid`;
      if (!companies.length || companies[0].status!=="verified") return json({error:"O acesso aos candidatos será liberado após a verificação da empresa."},403);
      const rows=await db().sql`select a.id,a.status,a.history,a.created_at,j.id as job_id,j.payload,w.profile
        from job_applications a join company_jobs j on j.id=a.job_id
        join candidate_workspaces w on w.user_id=a.candidate_user_id
        where j.company_id=${companies[0].id}::uuid order by a.created_at desc`;
      return json(rows.map(row=>({id:row.id,status:row.status,history:row.history,createdAt:row.created_at,
        job:{...row.payload,id:row.job_id},candidate:{fullName:row.profile?.fullName||"Candidato",
          email:row.profile?.email||"",city:row.profile?.city||"",education:row.profile?.education||"",goal:row.profile?.goal||""}})));
    }
    if (path === "employer/applications/status" && method === "POST") {
      if (!await rateLimit(userId,"application-status",60,60)) return json({error:"Muitas atualizações. Aguarde."},429);
      const value=await body(req);
      if (!validText(value.id,36) || !/^[0-9a-f-]{36}$/i.test(value.id) ||
          !["Em análise","Entrevista","Aprovada","Recusada"].includes(value.status)) return json({error:"Etapa inválida."},400);
      const owned=await db().sql`select a.id,a.status,a.candidate_user_id,j.payload from job_applications a
        join company_jobs j on j.id=a.job_id join company_profiles cp on cp.id=j.company_id
        where a.id=${value.id}::uuid and cp.user_id=${userId}::uuid and cp.status='verified'`;
      if (!owned.length) return json({error:"Candidatura não encontrada ou acesso não autorizado."},404);
      const current=owned[0].status;
      const allowed=current==="Enviada"?["Em análise","Entrevista","Aprovada","Recusada"]:current==="Em análise"?["Entrevista","Aprovada","Recusada"]:current==="Entrevista"?["Aprovada","Recusada"]:[];
      if(!allowed.includes(value.status)) return json({error:"Esta etapa não é permitida para o status atual da candidatura."},409);
      const updated=await db().sql`update job_applications set status=${value.status},
        history=history || jsonb_build_array(jsonb_build_object('status',${value.status},'at',now(),'by','employer')),
        updated_at=now() where id=${value.id}::uuid returning id,status,history`;
      if(!updated.length) return json({error:"A candidatura foi alterada em outra sessão. Atualize a página."},409);
      await createNotification(owned[0].candidate_user_id,"application_update","Sua candidatura foi atualizada",
        "A empresa atualizou sua candidatura para "+owned[0].payload.title+": "+value.status,"/candidaturas");
      return json(updated[0]);
    }

    if (path === "employer/drafts" && method === "GET") {
      const rows = await db().sql`select id, company, title, city, mode, contract, description, status, created_at
        from employer_job_drafts where user_id = ${userId}::uuid order by created_at desc`;
      return json(rows);
    }
    if (path === "employer/drafts" && method === "POST") {
      if (!await rateLimit(userId,"employer-draft",20,3600)) return json({error:"Limite de rascunhos atingido."},429);
      const value = await body(req);
      if (![["company",80],["title",100],["city",80],["description",1200]].every(([k,n])=>validText(value[k],n))) {
        return json({ error:"Confira os campos obrigatórios do rascunho." }, 400);
      }
      if (!["Presencial","Híbrido","Remoto"].includes(value.mode) ||
          !["Jovem Aprendiz","Estágio","CLT","Temporário"].includes(value.contract)) {
        return json({ error:"Modalidade ou tipo de contrato inválido." }, 400);
      }
      const rows = await db().sql`insert into employer_job_drafts
        (user_id,company,title,city,mode,contract,description)
        values (${userId}::uuid,${value.company.trim()},${value.title.trim()},${value.city.trim()},
          ${value.mode},${value.contract},${value.description.trim()})
        returning id,company,title,city,mode,contract,description,status,created_at`;
      return json(rows[0], 201);
    }
    if (path === "employer/drafts" && method === "DELETE") {
      const id = url.searchParams.get("id");
      if (!id) return json({ error:"ID do rascunho não informado." }, 400);
      await db().sql`delete from employer_job_drafts where id = ${id}::uuid and user_id = ${userId}::uuid`;
      return json({ ok:true });
    }

    if (path === "chat" && method === "GET") {
      const room = url.searchParams.get("room") || "geral";
      if (!ROOMS.has(room)) return json({ error:"Sala inválida." }, 400);
      await db().sql`delete from chat_presence where last_seen_at < now() - interval '45 seconds'`;
      const messages = await db().sql`select id, room, user_id, display_name, content, created_at
        from chat_messages where room = ${room} order by created_at desc limit 60`;
      const online = await db().sql`select count(*)::int as count from chat_presence
        where room = ${room} and last_seen_at > now() - interval '45 seconds'`;
      return json({ messages:messages.reverse(), onlineCount:online[0]?.count || 0 });
    }
    if (path === "chat" && method === "POST") {
      if (!await rateLimit(userId,"chat-message",12,60)) return json({error:"Você está enviando mensagens muito rapidamente. Aguarde."},429);
      const value = await body(req);
      if (!ROOMS.has(value.room) || !validText(value.displayName,24) || !validText(value.content,500)) {
        return json({ error:"Sala, apelido ou mensagem inválidos." }, 400);
      }
      const rows = await db().sql`insert into chat_messages (room,user_id,display_name,content)
        values (${value.room},${userId}::uuid,${value.displayName.trim().replace(/\s+/g," ").slice(0,24)},
          ${value.content.trim().slice(0,500)})
        returning id,room,user_id,display_name,content,created_at`;
      return json(rows[0], 201);
    }
    if (path === "chat/presence" && method === "POST") {
      if (!await rateLimit(userId,"chat-presence",40,60)) return json({error:"Atualização de presença muito frequente."},429);
      const value = await body(req);
      if (!ROOMS.has(value.room)) return json({ error:"Sala inválida." }, 400);
      const name = validText(value.displayName,24) ? value.displayName.trim().slice(0,24) : "Participante";
      await db().sql`insert into chat_presence (room,user_id,display_name,last_seen_at)
        values (${value.room},${userId}::uuid,${name},now())
        on conflict (room,user_id) do update set display_name=excluded.display_name,last_seen_at=now()`;
      return json({ ok:true });
    }

    return json({ error:"Rota não encontrada." }, 404);
  } catch (error) {
    console.error("[StartJobs API]", error);
    return json({ error: process.env.CONTEXT === "dev" ? error.message : "Não foi possível concluir a operação." }, 500);
  }
};

export const config = { path: "/api/*" };
