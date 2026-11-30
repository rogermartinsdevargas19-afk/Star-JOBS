import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, Users, Wifi, WifiOff, LoaderCircle, ShieldCheck, Hash } from 'lucide-react';
import { apiRequest } from './netlifyApi.js';

const ROOMS = [
  { id:'geral', label:'Geral', description:'Converse sobre o mercado de trabalho e compartilhe dicas.' },
  { id:'primeiro-emprego', label:'Primeiro emprego', description:'Dúvidas e experiências de quem está começando.' },
  { id:'administrativo', label:'Administrativo', description:'Vagas e carreira na área administrativa.' },
  { id:'atendimento', label:'Atendimento e vendas', description:'Troque ideias sobre atendimento, comércio e vendas.' },
  { id:'tecnologia', label:'Tecnologia', description:'Oportunidades em TI, suporte e áreas digitais.' },
  { id:'logistica', label:'Logística e produção', description:'Converse sobre estoque, expedição e produção.' }
];
const NICK_KEY = 'startjobs.chat.nickname.v1';
const MAX_MESSAGE = 500;

export default function ChatPage({ profile }) {
  const [room, setRoom] = useState('geral');
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [nickname, setNickname] = useState(() => {
    try { return localStorage.getItem(NICK_KEY) || profile?.fullName?.trim().split(/\\s+/)[0] || 'Participante'; }
    catch { return profile?.fullName?.trim().split(/\\s+/)[0] || 'Participante'; }
  });
  const [status, setStatus] = useState('connecting');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState(null);
  const [onlineCount, setOnlineCount] = useState(0);
  const listRef = useRef(null);
  const activeRoom = ROOMS.find(item => item.id === room) || ROOMS[0];

  useEffect(() => { try { localStorage.setItem(NICK_KEY, nickname.slice(0,24)); } catch {} }, [nickname]);

  useEffect(() => {
    let active = true;
    let pollTimer;
    let presenceTimer;
    setStatus('connecting');
    setError('');
    setMessages([]);
    setOnlineCount(0);

    async function refresh() {
      try {
        const data = await apiRequest('chat?room=' + encodeURIComponent(room));
        if (!active) return;
        setMessages(data.messages || []);
        setOnlineCount(data.onlineCount || 0);
        setStatus('connected');
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setError(err.message || 'Não foi possível conectar ao banco de dados.');
      }
    }
    async function heartbeat() {
      try {
        await apiRequest('chat/presence', { method:'POST', body:JSON.stringify({ room, displayName:nickname.trim().slice(0,24) || 'Participante' }) });
      } catch (err) {
        if (active) { setStatus('error'); setError(err.message || 'Falha ao atualizar presença.'); }
      }
    }

    (async () => {
      try {
        const session = await apiRequest('session');
        if (!active) return;
        setUserId(session.userId);
        await refresh();
        await heartbeat();
        if (!active) return;
        pollTimer = setInterval(refresh, 3000);
        presenceTimer = setInterval(heartbeat, 15000);
      } catch (err) {
        if (active) { setStatus('error'); setError(err.message || 'Não foi possível iniciar sua sessão.'); }
      }
    })();

    return () => {
      active = false;
      clearInterval(pollTimer);
      clearInterval(presenceTimer);
    };
  }, [room, nickname]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, room]);

  async function sendMessage(event) {
    event.preventDefault();
    const content = message.trim();
    const displayName = nickname.trim().replace(/\\s+/g, ' ').slice(0,24);
    if (!content || !displayName || content.length > MAX_MESSAGE || !userId || status !== 'connected' || sending) return;
    setSending(true);
    setError('');
    try {
      await apiRequest('chat', { method:'POST', body:JSON.stringify({ room, displayName, content }) });
      setMessage('');
      const data = await apiRequest('chat?room=' + encodeURIComponent(room));
      setMessages(data.messages || []);
      setOnlineCount(data.onlineCount || 0);
    } catch (err) {
      setError(err.message || 'Não foi possível enviar sua mensagem.');
    } finally { setSending(false); }
  }

  return <section className="page-section chat-page">
    <div className="page-intro">
      <span className="eyebrow blue">COMUNIDADE STARTJOBS</span>
      <h1>Bate-papo ao vivo</h1>
      <p>Converse com outras pessoas, compartilhe dicas e troque informações sobre o mercado de trabalho.</p>
    </div>
    <div className="chat-safety"><ShieldCheck size={18}/><span>Use um apelido. Não compartilhe telefone, endereço, documentos, senhas ou dados pessoais. As salas são públicas e não há mensagens privadas.</span></div>
    {status==='error' && <div className="chat-setup-notice"><strong>Não foi possível conectar ao Netlify Database.</strong><p>{error} Confirme se o banco foi provisionado no painel do Netlify e se STARTJOBS_SESSION_SECRET está configurada.</p></div>}
    <div className="chat-layout">
      <aside className="chat-sidebar">
        <div className="chat-sidebar-title"><div><span className="eyebrow blue">SALAS PÚBLICAS</span><h2>Comunidade</h2></div><Users size={19}/></div>
        {ROOMS.map(item => <button key={item.id} className={room===item.id?'chat-room active':'chat-room'} onClick={()=>setRoom(item.id)}><Hash size={16}/><span>{item.label}</span>{room===item.id&&<i/>}</button>)}
        <p className="chat-room-hint">{activeRoom.description}</p>
      </aside>
      <div className="chat-panel">
        <div className="chat-panel-head">
          <div><span className="eyebrow blue">SALA DE CONVERSA</span><h2><Hash size={18}/>{activeRoom.label}</h2></div>
          <div className="chat-head-status"><span className="chat-online-count"><Users size={13}/>{onlineCount} online</span><span className={'chat-connection '+(status==='connected'?'online':status==='connecting'?'pending':'offline')}>
            {status==='connected'?<Wifi size={14}/>:status==='connecting'?<LoaderCircle size={14} className="chat-spin"/>:<WifiOff size={14}/>}
            {status==='connected'?'Conectado':status==='connecting'?'Conectando…':'Desconectado'}
          </span></div>
        </div>
        <div className="chat-messages" ref={listRef} aria-live="polite" aria-label="Mensagens da sala">
          {status==='connecting' && <div className="chat-empty"><LoaderCircle size={25} className="chat-spin"/><strong>Conectando à comunidade…</strong></div>}
          {status==='connected' && messages.length===0 && <div className="chat-empty"><MessageCircle size={28}/><strong>Comece a conversa!</strong><p>Você está na sala {activeRoom.label}. Envie a primeira mensagem.</p></div>}
          {messages.map(item => <article key={item.id} className={'chat-message '+(item.user_id===userId?'mine':'')}>
            <div className="chat-message-avatar">{(item.display_name||'P')[0].toUpperCase()}</div>
            <div className="chat-message-content"><div className="chat-message-meta"><strong>{item.user_id===userId?'Você':item.display_name}</strong><time>{new Date(item.created_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</time></div><p>{item.content}</p></div>
          </article>)}
        </div>
        <form className="chat-compose" onSubmit={sendMessage}>
          <label className="chat-nickname"><span>Seu apelido</span><input value={nickname} maxLength={24} onChange={e=>setNickname(e.target.value)} aria-label="Seu apelido no bate-papo"/></label>
          <div className="chat-compose-row"><input value={message} onChange={e=>setMessage(e.target.value.slice(0,MAX_MESSAGE))} placeholder={status==='connected'?'Escreva uma mensagem…':'Aguardando conexão com o chat…'} maxLength={MAX_MESSAGE} disabled={status!=='connected'} aria-label="Mensagem"/><button type="submit" disabled={status!=='connected'||!message.trim()||!nickname.trim()||sending} aria-label="Enviar mensagem">{sending?<LoaderCircle size={18} className="chat-spin"/>:<Send size={18}/>}</button></div>
          <div className="chat-compose-foot"><span>Seja respeitoso. Não publique dados pessoais ou conteúdo ofensivo.</span><small>{message.length}/{MAX_MESSAGE}</small></div>
          {error && status!=='error' && <p className="chat-inline-error" role="alert">{error}</p>}
        </form>
      </div>
    </div>
  </section>;
}
