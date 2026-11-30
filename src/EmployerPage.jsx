import React, { useEffect, useState } from 'react';
import { Building2, Plus, BriefcaseBusiness, MapPin, Laptop, Trash2, Info, Users } from 'lucide-react';

const KEY='startjobs.employer.drafts.v1';
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return []}};

export default function EmployerPage(){
  const [jobs,setJobs]=useState(read);
  const [form,setForm]=useState({company:'',title:'',city:'',mode:'Presencial',contract:'Jovem Aprendiz',description:''});
  const [notice,setNotice]=useState('');
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(jobs))},[jobs]);
  function publish(event){
    event.preventDefault();
    if(!form.company.trim()||!form.title.trim()||!form.city.trim()||!form.description.trim()){setNotice('Preencha todos os campos para salvar o rascunho.');return}
    setJobs(prev=>[{id:Date.now(),...form,status:'Rascunho',createdAt:new Date().toISOString()},...prev]);
    setForm({company:'',title:'',city:'',mode:'Presencial',contract:'Jovem Aprendiz',description:''});
    setNotice('Rascunho salvo neste navegador. Ainda não foi publicado para candidatos.');
  }
  return <section className="page-section employer-page">
    <div className="page-intro"><span className="eyebrow blue">ÁREA DE EMPRESAS</span><h1>Encontre novos talentos</h1><p>Prepare oportunidades inclusivas para quem está começando a carreira.</p></div>
    <div className="employer-notice"><Info size={18}/><span><strong>Modo de demonstração:</strong> os anúncios ficam somente neste navegador. Ainda não existe conta empresarial, publicação pública, recebimento de currículos ou seleção conectada ao banco de dados.</span></div>
    <div className="employer-grid">
      <form className="employer-form" onSubmit={publish}><div className="side-card-title"><h2><Plus size={18}/> Criar oportunidade</h2><Building2 size={20}/></div>
        <label className="field"><span>Nome da empresa</span><input value={form.company} onChange={e=>setForm(p=>({...p,company:e.target.value}))} maxLength={80}/></label>
        <label className="field"><span>Título da vaga</span><input value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} maxLength={100}/></label>
        <label className="field"><span>Cidade / Estado</span><input value={form.city} onChange={e=>setForm(p=>({...p,city:e.target.value}))} maxLength={80}/></label>
        <div className="form-grid"><label className="field"><span>Modalidade</span><select value={form.mode} onChange={e=>setForm(p=>({...p,mode:e.target.value}))}><option>Presencial</option><option>Híbrido</option><option>Remoto</option></select></label><label className="field"><span>Tipo de oportunidade</span><select value={form.contract} onChange={e=>setForm(p=>({...p,contract:e.target.value}))}><option>Jovem Aprendiz</option><option>Estágio</option><option>CLT</option><option>Temporário</option></select></label></div>
        <label className="field"><span>Descrição e requisitos</span><textarea rows="4" value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} maxLength={1200}/></label>
        {notice&&<p className="employer-feedback" role="status">{notice}</p>}<button className="primary-btn" type="submit"><Plus size={16}/> Salvar rascunho</button>
      </form>
      <div className="employer-list"><div className="side-card-title"><h2>Minhas oportunidades</h2><span className="completion-count">{jobs.length} rascunhos</span></div>
        {jobs.length===0?<div className="empty-state"><BriefcaseBusiness size={28}/><h3>Nenhum rascunho ainda</h3><p>Preencha o formulário para visualizar uma oportunidade nesta área.</p></div>:jobs.map(job=><article className="employer-job-card" key={job.id}><div><span className="eyebrow blue">{job.status}</span><h3>{job.title}</h3><p><strong>{job.company}</strong> · <MapPin size={13}/>{job.city} · <Laptop size={13}/>{job.mode}</p><small>{job.contract}</small><p>{job.description}</p></div><button className="danger-action" onClick={()=>setJobs(prev=>prev.filter(item=>item.id!==job.id))} aria-label="Excluir rascunho"><Trash2 size={15}/> Excluir</button></article>)}
      </div>
    </div>
  </section>
}