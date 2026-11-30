import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Plus, BriefcaseBusiness, MapPin, Laptop, Trash2, Info, LoaderCircle, Database, WifiOff } from 'lucide-react';
import { getSupabase, ensureAnonymousSession } from './supabase.js';

const KEY = 'startjobs.employer.drafts.v1';
const emptyForm = { company:'', title:'', city:'', mode:'Presencial', contract:'Jovem Aprendiz', description:'' };
const readLocal = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

export default function EmployerPage() {
  const supabase = useMemo(() => getSupabase(), []);
  const [jobs, setJobs] = useState(readLocal);
  const [form, setForm] = useState(emptyForm);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(Boolean(supabase));
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState(null);
  const [databaseReady, setDatabaseReady] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDrafts() {
      if (!supabase) { setLoading(false); setNotice('Banco não conectado. Os rascunhos ficam somente neste navegador.'); return; }
      try {
        const session = await ensureAnonymousSession(supabase);
        if (!session?.user?.id) throw new Error('Não foi possível iniciar sua sessão.');
        if (!active) return;
        setUserId(session.user.id);
        const { data, error } = await supabase.from('employer_job_drafts')
          .select('id, company, title, city, mode, contract, description, status, created_at')
          .order('created_at', { ascending:false });
        if (error) throw error;
        if (!active) return;
        const rows = (data || []).map(row => ({ ...row, createdAt:row.created_at }));
        setJobs(rows);
        setDatabaseReady(true);
        setNotice('Banco conectado. Seus rascunhos estão salvos na nuvem e só você pode visualizá-los.');
      } catch (error) {
        if (active) {
          setNotice(error.message || 'Não foi possível carregar os rascunhos do banco.');
          setDatabaseReady(false);
        }
      } finally { if (active) setLoading(false); }
    }
    loadDrafts();
    return () => { active = false; };
  }, [supabase]);

  useEffect(() => {
    if (!databaseReady) {
      try { localStorage.setItem(KEY, JSON.stringify(jobs)); } catch {}
    }
  }, [jobs, databaseReady]);

  async function publish(event) {
    event.preventDefault();
    if (!form.company.trim() || !form.title.trim() || !form.city.trim() || !form.description.trim()) {
      setNotice('Preencha todos os campos para salvar o rascunho.'); return;
    }
    setSaving(true);
    try {
      if (supabase && userId && databaseReady) {
        const { data, error } = await supabase.from('employer_job_drafts').insert({
          user_id:userId, company:form.company.trim(), title:form.title.trim(), city:form.city.trim(),
          mode:form.mode, contract:form.contract, description:form.description.trim()
        }).select('id, company, title, city, mode, contract, description, status, created_at').single();
        if (error) throw error;
        setJobs(previous => [{ ...data, createdAt:data.created_at }, ...previous]);
        setNotice('Rascunho salvo no banco de dados Supabase.');
      } else {
        const local = { id:Date.now(), ...form, status:'Rascunho', createdAt:new Date().toISOString() };
        setJobs(previous => [local, ...previous]);
        setNotice('Banco indisponível: rascunho salvo apenas neste navegador.');
      }
      setForm(emptyForm);
    } catch (error) {
      setNotice(error.message || 'Não foi possível salvar o rascunho.');
    } finally { setSaving(false); }
  }

  async function removeDraft(id) {
    if (supabase && databaseReady) {
      const { error } = await supabase.from('employer_job_drafts').delete().eq('id', id);
      if (error) { setNotice(error.message || 'Não foi possível excluir o rascunho.'); return; }
    }
    setJobs(previous => previous.filter(item => item.id !== id));
    setNotice(databaseReady ? 'Rascunho excluído do banco.' : 'Rascunho removido deste navegador.');
  }

  return <section className="page-section employer-page">
    <div className="page-intro"><span className="eyebrow blue">ÁREA DE EMPRESAS</span><h1>Encontre novos talentos</h1><p>Prepare oportunidades inclusivas para quem está começando a carreira.</p></div>
    <div className="employer-notice"><Info size={18}/><span><strong>{databaseReady ? 'Banco de dados conectado:' : 'Atenção:'}</strong> {notice || 'Verificando conexão com o Supabase…'} A publicação pública ainda depende de cadastro empresarial verificado.</span></div>
    {!supabase && <div className="employer-notice"><WifiOff size={18}/><span>Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para usar o banco de dados.</span></div>}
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
