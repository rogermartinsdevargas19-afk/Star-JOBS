import React, { useEffect, useState } from 'react';
import { Building2, Plus, MapPin, Laptop, Trash2, Info, LoaderCircle, Database, WifiOff } from 'lucide-react';
import { apiRequest } from './netlifyApi.js';

const KEY = 'startjobs.employer.drafts.v1';
const emptyForm = { company:'', title:'', city:'', mode:'Presencial', contract:'Jovem Aprendiz', description:'' };
const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

export default function EmployerPage() {
  const [jobs, setJobs] = useState(readLocal);
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState('Conectando ao Netlify Database…');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [databaseReady, setDatabaseReady] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest('employer/drafts').then(rows => {
      if (!active) return;
      setJobs(rows.map(row => ({ ...row, createdAt:row.created_at })));
      setDatabaseReady(true);
      setNotice('Banco conectado. Seus rascunhos ficam privados e sincronizados na nuvem.');
    }).catch(error => {
      if (active) setNotice(error.message || 'Banco indisponível. Os rascunhos serão mantidos neste navegador.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!databaseReady) {
      try { localStorage.setItem(KEY, JSON.stringify(jobs)); } catch {}
    }
  }, [jobs, databaseReady]);

  async function publish(event) {
    event.preventDefault();
    if (![form.company,form.title,form.city,form.description].every(value => value.trim())) {
      setNotice('Preencha todos os campos para salvar o rascunho.'); return;
    }
    setSaving(true);
    try {
      const row = await apiRequest('employer/drafts', { method:'POST', body:JSON.stringify(form) });
      setJobs(previous => [{ ...row, createdAt:row.created_at }, ...previous]);
      setDatabaseReady(true);
      setNotice('Rascunho salvo no Netlify Database.');
      setForm(emptyForm);
    } catch (error) {
      const local = { id:Date.now(), ...form, status:'Rascunho (local)', createdAt:new Date().toISOString() };
      setJobs(previous => [local, ...previous]);
      setNotice('Não foi possível conectar ao banco. Rascunho salvo apenas neste navegador: ' + error.message);
    } finally { setSaving(false); }
  }

  async function removeDraft(id) {
    if (databaseReady) {
      try { await apiRequest('employer/drafts?id=' + encodeURIComponent(id), { method:'DELETE' }); }
      catch (error) { setNotice(error.message || 'Não foi possível excluir o rascunho.'); return; }
    }
    setJobs(previous => previous.filter(item => item.id !== id));
    setNotice(databaseReady ? 'Rascunho excluído do Netlify Database.' : 'Rascunho removido deste navegador.');
  }

  return <section className="page-section employer-page">
    <div className="page-intro"><span className="eyebrow blue">ÁREA DE EMPRESAS</span><h1>Encontre novos talentos</h1><p>Prepare oportunidades inclusivas para quem está começando a carreira.</p></div>
    <div className="employer-notice"><Info size={18}/><span><strong>{databaseReady ? 'Netlify Database conectado:' : 'Banco de dados:'}</strong> {notice} A publicação pública ainda depende de cadastro empresarial verificado.</span></div>
    {!databaseReady && !loading && <div className="employer-notice"><WifiOff size={18}/><span>Verifique se o Netlify Database foi provisionado e se a variável STARTJOBS_SESSION_SECRET está configurada no ambiente do site.</span></div>}
    <div className="employer-grid">
      <form className="employer-form" onSubmit={publish}><div className="side-card-title"><h2><Plus size={18}/> Criar oportunidade</h2><Building2 size={20}/></div>
        <label className="field"><span>Nome da empresa</span><input value={form.company} onChange={e=>setForm(p=>({...p,company:e.target.value}))} maxLength={80}/></label>
        <label className="field"><span>Título da vaga</span><input value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} maxLength={100}/></label>
        <label className="field"><span>Cidade / Estado</span><input value={form.city} onChange={e=>setForm(p=>({...p,city:e.target.value}))} maxLength={80}/></label>
        <div className="form-grid"><label className="field"><span>Modalidade</span><select value={form.mode} onChange={e=>setForm(p=>({...p,mode:e.target.value}))}><option>Presencial</option><option>Híbrido</option><option>Remoto</option></select></label><label className="field"><span>Tipo de oportunidade</span><select value={form.contract} onChange={e=>setForm(p=>({...p,contract:e.target.value}))}><option>Jovem Aprendiz</option><option>Estágio</option><option>CLT</option><option>Temporário</option></select></label></div>
        <label className="field"><span>Descrição e requisitos</span><textarea rows="4" value={form.description} onChange={e=>setForm(p=>({...p,description:e.target.value}))} maxLength={1200}/></label>
        {notice && <p className="employer-feedback" role="status">{notice}</p>}
        <button className="primary-btn" type="submit" disabled={saving || loading}>{saving ? <LoaderCircle size={16}/> : <Plus size={16}/>} {saving ? 'Salvando…' : 'Salvar rascunho'}</button>
      </form>
      <div className="employer-list"><div className="side-card-title"><h2>Minhas oportunidades</h2><span className="completion-count">{jobs.length} rascunhos</span></div>
        {loading ? <div className="empty-state"><LoaderCircle size={26}/><h3>Conectando ao banco…</h3></div> : jobs.length===0 ? <div className="empty-state"><Database size={28}/><h3>Nenhum rascunho ainda</h3><p>Crie uma oportunidade para salvá-la com segurança.</p></div> : jobs.map(job=><article className="employer-job-card" key={job.id}><div><span className="eyebrow blue">{job.status}</span><h3>{job.title}</h3><p><strong>{job.company}</strong> · <MapPin size={13}/>{job.city} · <Laptop size={13}/>{job.mode}</p><small>{job.contract}</small><p>{job.description}</p></div><button className="danger-action" onClick={()=>removeDraft(job.id)} aria-label="Excluir rascunho"><Trash2 size={15}/> Excluir</button></article>)}
      </div>
    </div>
  </section>;
}
