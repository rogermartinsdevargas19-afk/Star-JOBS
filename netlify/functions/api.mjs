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
  const [id, expires, signature] = decodeURIComponent(token).split(".");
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
async function body(req) {
  const length = Number(req.headers.get("content-length") || 0);
  if (length > 200_000) throw new Error("Requisição muito grande.");
  return req.json();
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
  const rows = await db().sql\`insert into api_rate_limits (user_id,route,window_started_at,request_count)
    values (\${userId}::uuid,\${route},now(),1)
    on conflict (user_id,route) do update set
      request_count = case when api_rate_limits.window_started_at < now() - make_interval(secs => \${windowSeconds}) then 1 else api_rate_limits.request_count + 1 end,
      window_started_at = case when api_rate_limits.window_started_at < now() - make_interval(secs => \${windowSeconds}) then now() else api_rate_limits.window_started_at end
    returning request_count\`;
  return Number(rows[0]?.request_count || 0) <= max;
}
function ageFromBirthDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(\`\${value}T00:00:00Z\`);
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
  return db().sql\`insert into user_notifications (user_id,kind,title,message,link)
    values (\${userId}::uuid,\${kind},\${title},\${message},\${link})\`;
}

function validText(value, max) {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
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
      for (const job of JOBS) {
        await db().sql`insert into job_catalog (id,payload,source,published)
          values (${job.id},${JSON.stringify(job)}::jsonb,'demo',true)
          on conflict (id) do update set payload=excluded.payload, updated_at=now()
          where job_catalog.source='demo'`;
      }
      const rows = await db().sql`select payload from job_catalog where published=true order by created_at asc`;
      return json(rows.map(row => row.payload));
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
      await db().sql`delete from candidate_workspaces where user_id = ${userId}::uuid`;
      await db().sql`delete from employer_job_drafts where user_id = ${userId}::uuid`;
      await db().sql`delete from chat_messages where user_id = ${userId}::uuid`;
      await db().sql`delete from chat_presence where user_id = ${userId}::uuid`;
      return json({ ok:true });
    }

    if (path === "data" && method === "PUT") {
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

    if (path === "employer/drafts" && method === "GET") {
      const rows = await db().sql`select id, company, title, city, mode, contract, description, status, created_at
        from employer_job_drafts where user_id = ${userId}::uuid order by created_at desc`;
      return json(rows);
    }
    if (path === "employer/drafts" && method === "POST") {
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
