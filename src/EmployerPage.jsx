import React, { useEffect, useState } from 'react';
import { Building2, Plus, MapPin, Laptop, Info, LoaderCircle, ShieldCheck, Users, BriefcaseBusiness, Clock3 } from 'lucide-react';
import { apiRequest } from './netlifyApi.js';

const emptyCompany = { companyName:'', contactName:'', contactEmail:'', website:'', city:'', description:'' };
const emptyJob = { title:'', city:'', mode:'Presencial', contract:'Jovem Aprendiz', salary:'', category:'Administrativo', description:'' };

export default function EmployerPage() {
  const [company,setCompany] = useState(null);
  const [companyForm,setCompanyForm] = useState(emptyCompany);
  const [jobForm,setJobForm] = useState(emptyJob);
  const [jobs,setJobs] = useState([]);
  const [applications,setApplications] = useState([]);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [notice,setNotice] = useState('');
  const [tab,setTab] = useState('overview');

  useEffect(()=>{
    let active=true;
    Promise.all([
      apiRequest('employer/profile'),
      apiRequest('employer/jobs')
    ]).then(([profile,ownJobs])=>{
      if(!active)return;
      setCompany(profile);
      if(profile)setCompanyForm({companyName:profile.company_name,contactName:profile.contact_name,contactEmail:profile.contact_email,website:profile.website||'',city:profile.city,description:profile.description||''});
      setJobs(ownJobs||[]);
      if(profile?.status==='verified') apiRequest('employer/applications').then(rows=>{if(active)setApplications(rows||[]);}).catch(()=>{});
    }).catch(error=>{if(active)setNotice(error.message||'Não foi possível carregar a área empresarial.');})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{
    if(company?.status!=='verified')return undefined;
    const timer=setInterval(()=>{apiRequest('employer/applications').then(rows=>setApplications(rows||[])).catch(()=>{});},30000);
    return ()=>clearInterval(timer);
  },[company?.status]);

  async function saveCompany(event){
    event.preventDefault();setSaving(true);setNotice('');
    try{
      const saved=await apiRequest('employer/profile',{method:'POST',body:JSON.stringify(companyForm)});
      setCompany(saved);setNotice('Cadastro enviado. A empresa está aguardando verificação antes de publicar vagas.');
    }catch(error){setNotice(error.message||'Não foi possível salvar o cadastro.');}
    finally{setSaving(false);}
  }
  async function createJob(event){
    event.preventDefault();setSaving(true);setNotice('');
    try{
      const job=await apiRequest('employer/jobs',{method:'POST',body:JSON.stringify(jobForm)});
      setJobs(old=>[job,...old]);setJobForm(emptyJob);
      setNotice(job.status==='pending_review'?'Vaga enviada para revisão.':'Rascunho salvo. A publicação será liberada após verificação da empresa e revisão da vaga.');
    }catch(error){setNotice(error.message||'Não foi possível salvar a oportunidade.');}
    finally{setSaving(false);}
  }
  async function updateStatus(application,status){
    try{
      const updated=await apiRequest('employer/applications/status',{method:'POST',body:JSON.stringify({id:application.id,status})});
      setApplications(old=>old.map(item=>item.id===updated.id?{...item,...updated}:item));
      setNotice('Etapa da candidatura atualizada e candidato notificado.');
    }catch(error){setNotice(error.message||'Não foi possível atualizar a candidatura.');}
  }
  async function pauseJob(job){
    try{
      await apiRequest('employer/jobs/status',{method:'POST',body:JSON.stringify({id:job.id,status:'paused'})});
      setJobs(old=>old.map(item=>item.id===job.id?{...item,status:'paused'}:item));
      setNotice('Vaga pausada e removida da busca pública.');
    }catch(error){setNotice(error.message||'Não foi possível pausar a vaga.');}
  }
  async function deleteJob(job){
    if(!window.confirm('Excluir este rascunho de vaga?'))return;
    try{
      await apiRequest('employer/jobs?id='+encodeURIComponent(job.id),{method:'DELETE'});
      setJobs(old=>old.filter(item=>item.id!==job.id));
      setNotice('Rascunho removido.');
    }catch(error){setNotice(error.message||'Não foi possível excluir a vaga.');}
  }

  if(loading)return <section className="page-section"><div className="empty-state"><LoaderCircle size={28}/><h3>Carregando área empresarial…</h3></div></section>;

  return <section className="page-section employer-page">
    <div className="page-intro"><span className="eyebrow blue">ÁREA DE EMPRESAS</span><h1>Recrute com o StartJobs</h1><p>Cadastre sua empresa, envie oportunidades para revisão e acompanhe candidatos quando sua empresa estiver verificada.</p></div>
    <div className="employer-trust-banner"><ShieldCheck size={20}/><div><strong>Empresas verificadas e vagas revisadas</strong><p>Para proteger candidatos, nenhuma vaga enviada é publicada automaticamente. A equipe precisa verificar a empresa e aprovar cada oportunidade.</p></div></div>
    {notice&&<div className="employer-notice" role="status"><Info size={18}/><span>{notice}</span></div>}
    <div className="employer-tabs">
      <button className={tab==='overview'?'active':''} onClick={()=>setTab('overview')}><Building2 size={16}/> Empresa</button>
      <button className={tab==='jobs'?'active':''} onClick={()=>setTab('jobs')}><BriefcaseBusiness size={16}/> Vagas ({jobs.length})</button>
      <button className={tab==='applications'?'active':''} onClick={()=>setTab('applications')}><Users size={16}/> Candidatos ({applications.length})</button>
    </div>

    {tab==='overview'&&<div className="employer-grid">
      <form className="employer-form" onSubmit={saveCompany}>
        <div className="side-card-title"><h2><Building2 size={18}/> Cadastro da empresa</h2></div>
        <label className="field"><span>Razão social / nome público *</span><input required maxLength="120" value={companyForm.companyName} onChange={e=>setCompanyForm(p=>({...p,companyName:e.target.value}))}/></label>
        <label className="field"><span>Responsável pelo contato *</span><input required maxLength="100" value={companyForm.contactName} onChange={e=>setCompanyForm(p=>({...p,contactName:e.target.value}))}/></label>
        <label className="field"><span>E-mail corporativo *</span><input required type="email" maxLength="254" value={companyForm.contactEmail} onChange={e=>setCompanyForm(p=>({...p,contactEmail:e.target.value}))}/></label>
        <label className="field"><span>Site da empresa</span><input type="url" maxLength="200" placeholder="https://" value={companyForm.website} onChange={e=>setCompanyForm(p=>({...p,website:e.target.value}))}/></label>
        <label className="field"><span>Cidade / Estado *</span><input required maxLength="100" value={companyForm.city} onChange={e=>setCompanyForm(p=>({...p,city:e.target.value}))}/></label>
        <label className="field"><span>Apresentação da empresa</span><textarea rows="3" maxLength="1000" value={companyForm.description} onChange={e=>setCompanyForm(p=>({...p,description:e.target.value}))}/></label>
        <button className="primary-btn" disabled={saving}>{saving?<LoaderCircle size={16}/>:<ShieldCheck size={16}/>} Enviar / atualizar cadastro</button>
      </form>
      <aside className="employer-status-card">
        <span className="eyebrow blue">STATUS DA EMPRESA</span>
        <div className={'verification-state '+(company?.status==='verified'?'verified':'pending')}><ShieldCheck size={24}/><strong>{company?.status==='verified'?'Empresa verificada':company?.status==='rejected'?'Cadastro não aprovado':company?'Aguardando verificação':'Cadastro não enviado'}</strong></div>
        <p>{company?.status==='verified'?'Sua empresa pode enviar vagas para revisão e acessar candidaturas das oportunidades aprovadas.': 'O cadastro será analisado antes de liberar publicação de vagas e acesso aos dados de candidatos.'}</p>
        <ul><li>Dados de contato protegidos</li><li>Publicação de vagas após revisão</li><li>Acesso a candidatos somente nas vagas da empresa</li></ul>
      </aside>
    </div>}

    {tab==='jobs'&&<div className="employer-grid">
      <form className="employer-form" onSubmit={createJob}>
        <div className="side-card-title"><h2><Plus size={18}/> Enviar nova vaga</h2></div>
        <label className="field"><span>Título da oportunidade *</span><input required maxLength="100" value={jobForm.title} onChange={e=>setJobForm(p=>({...p,title:e.target.value}))}/></label>
        <label className="field"><span>Cidade / Estado *</span><input required maxLength="100" value={jobForm.city} onChange={e=>setJobForm(p=>({...p,city:e.target.value}))}/></label>
        <div className="form-grid"><label className="field"><span>Modalidade</span><select value={jobForm.mode} onChange={e=>setJobForm(p=>({...p,mode:e.target.value}))}><option>Presencial</option><option>Híbrido</option><option>Remoto</option></select></label><label className="field"><span>Contrato</span><select value={jobForm.contract} onChange={e=>setJobForm(p=>({...p,contract:e.target.value}))}><option>Jovem Aprendiz</option><option>Estágio</option><option>CLT</option><option>Temporário</option></select></label></div>
        <label className="field"><span>Área profissional</span><select value={jobForm.category} onChange={e=>setJobForm(p=>({...p,category:e.target.value}))}>{['Administrativo','Atendimento','Comércio','Logística','Marketing','Produção','Serviços','Tecnologia','Outras oportunidades'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="field"><span>Salário / bolsa *</span><input required maxLength="100" placeholder="Ex.: R$ 1.500/mês ou a combinar" value={jobForm.salary} onChange={e=>setJobForm(p=>({...p,salary:e.target.value}))}/></label>
        <label className="field"><span>Descrição, atividades e requisitos *</span><textarea required rows="5" maxLength="3000" value={jobForm.description} onChange={e=>setJobForm(p=>({...p,description:e.target.value}))}/></label>
        <button className="primary-btn" disabled={saving||!company}>{saving?<LoaderCircle size={16}/>:<Plus size={16}/>} Enviar vaga para análise</button>
        {!company&&<small>Cadastre a empresa na aba Empresa antes de enviar vagas.</small>}
      </form>
      <div className="employer-list"><div className="side-card-title"><h2>Oportunidades enviadas</h2><span className="completion-count">{jobs.length}</span></div>
        {!jobs.length?<div className="empty-state"><BriefcaseBusiness size={28}/><h3>Nenhuma vaga enviada</h3><p>As vagas aparecerão aqui com o status de revisão.</p></div>:jobs.map(job=><article className="employer-job-card" key={job.id}><div><span className="eyebrow blue">{job.status==='published'?'Publicada':job.status==='pending_review'?'Em revisão':job.status==='paused'?'Pausada':job.status==='rejected'?'Não aprovada':'Rascunho / aguardando verificação'}</span><h3>{job.title}</h3><p><MapPin size={13}/>{job.city} · <Laptop size={13}/>{job.mode}</p><small>{job.contract} · {job.salary}</small><p>{job.description}</p></div><div className="employer-job-actions">{job.status==='published'?<button className="secondary-btn" onClick={()=>pauseJob(job)}>Pausar vaga</button>:<button className="danger-action" onClick={()=>deleteJob(job)}>Excluir</button>}</div></article>)}
      </div>
    </div>}

    {tab==='applications'&&<div className="employer-list">
      {company?.status!=='verified'?<div className="empty-state"><ShieldCheck size={30}/><h3>Verificação necessária</h3><p>O acesso aos dados dos candidatos só será liberado depois da verificação da empresa.</p></div>:!applications.length?<div className="empty-state"><Users size={30}/><h3>Nenhuma candidatura recebida</h3><p>Quando uma vaga aprovada receber inscrições, elas aparecerão aqui.</p></div>:applications.map(app=><article className="employer-applicant-card" key={app.id}><div><span className="eyebrow blue">{app.job.title}</span><h3>{app.candidate.fullName}</h3><p>{app.candidate.city} · {app.candidate.education}</p><p>{app.candidate.email}</p><small>{app.candidate.goal}</small></div><label className="field"><span>Etapa da candidatura</span><select value={app.status} disabled={app.status==='Cancelada'||app.status==='Aprovada'||app.status==='Recusada'} onChange={e=>updateStatus(app,e.target.value)}><option>Enviada</option><option>Em análise</option><option>Entrevista</option><option>Aprovada</option><option>Recusada</option><option disabled>Cancelada</option></select></label></article>)}
    </div>}
  </section>;
}
