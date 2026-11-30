import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Send, Users, Wifi, WifiOff, LoaderCircle, ShieldCheck, Hash } from 'lucide-react';
import { getSupabase, ensureAnonymousSession } from './supabase.js';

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
  const supabase = useMemo(() => getSupabase(), []);
  const [room, setRoom] = useState('geral');
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [nickname, setNickname] = useState(() => {
    try { return localStorage.getItem(NICK_KEY) || profile?.fullName?.trim().split(/\s+/)[0] || 'Participante'; }
    catch { return profile?.fullName?.trim().split(/\s+/)[0] || 'Participante'; }
  });
  const [status, setStatus] = useState(supabase ? 'connecting' : 'not-configured');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState(null);
  const listRef = useRef(null);
  const channelRef = useRef(null);
  const [onlineCount, setOnlineCount] = useState(0);
  const activeRoom = ROOMS.find(item => item.id === room) || ROOMS[0];

  useEffect(() => {
    try { localStorage.setItem(NICK_KEY, nickname.slice(0,24)); } catch {}
  }, [nickname]);

  useEffect(() => {
    if (!supabase) { setStatus('not-configured'); return undefined; }
    let cancelled = false;
    let channel = null;

    async function connect() {
      setStatus('connecting');
      setError('');
      setMessages([]);
      setOnlineCount(0);
      try {
        const session = await ensureAnonymousSession(supabase);
        if (!session?.user?.id) throw new Error('Não foi possível iniciar sua sessão de bate-papo.');
        if (cancelled) return;
        setUserId(session.user.id);

        const history = await supabase.from('chat_messages')
          .select('id, room, user_id, display_name, content, created_at')
          .eq('room', room).order('created_at', { ascending: false }).limit(60);
        if (history.error) throw history.error;
        if (cancelled) return;
        setMessages((history.data || []).reverse());

        channel = supabase.channel('startjobs-chat-' + room, { config: { presence: { key: session.user.id } } })
          .on('presence', { event: 'sync' }, () => {
            if (!cancelled && channel) setOnlineCount(Object.keys(channel.presenceState()).length);
          })
          .on('postgres_changes', {
            event: 'INSERT', schema: 'public', table: 'chat_messages', filter: 'room=eq.' + room
          }, payload => {
            const incoming = payload.new;
            setMessages(previous => previous.some(item => item.id === incoming.id) ? previous : [...previous, incoming].slice(-60));
          })
          .subscribe(async subscriptionStatus => {
            if (cancelled) return;
            if (subscriptionStatus === 'SUBSCRIBED') {
              setStatus('connected');
              channelRef.current = channel;
              try { await channel.track({ display_name: nickname.trim().slice(0,24) || 'Participante' }); } catch {}
            }
            if (subscriptionStatus === 'CHANNEL_ERROR' || subscriptionStatus === 'TIMED_OUT') {
              setStatus('error');
              setError('A conexão em tempo real caiu. Tente trocar de sala ou recarregar a página.');
            }
          });
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setError(err.message || 'Não foi possível conectar ao bate-papo.');
        }
      }
    }

    connect();
    return () => {
      cancelled = true;
      channelRef.current = null;
      if (channel) supabase.removeChannel(channel);
    };
  }, [supabase, room]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, room]);

  useEffect(() => {
    if (status === 'connected' && channelRef.current) {
      channelRef.current.track({ display_name: nickname.trim().slice(0,24) || 'Participante' }).catch(() => {});
    }
  }, [nickname, status]);

  async function sendMessage(event) {
    event.preventDefault();
    const content = message.trim();
    const displayName = nickname.trim().replace(/\s+/g, ' ').slice(0,24);
    if (!content || !displayName || content.length > MAX_MESSAGE || !userId || status !== 'connected' || sending) return;
    setSending(true);
    setError('');
    try {
      const { error: insertError } = await supabase.from('chat_messages').insert({
        room, user_id: userId, display_name: displayName, content
      });
      if (insertError) throw insertError;
      setMessage('');
    } catch (err) {
      setError(err.message || 'Não foi possível enviar sua mensagem.');
    } finally {
      setSending(false);
    }
  }

  return <section className="page-section chat-page">
    <div className="page-intro">
      <span className="eyebrow blue">COMUNIDADE STARTJOBS</span>
      <h1>Bate-papo ao vivo</h1>
      <p>Converse com outras pessoas, compartilhe dicas e troque informações sobre o mercado de trabalho.</p>
    </div>

    <div className="chat-safety"><ShieldCheck size={18}/><span>Use um apelido. Não compartilhe telefone, endereço, documentos, senhas ou dados pessoais. As salas são públicas e não há mensagens privadas.</span></div>

    {!supabase && <div className="chat-setup-notice"><strong>Falta conectar o serviço de mensagens.</strong><p>O layout já está pronto, mas a conversa em tempo real só será ativada depois de configurar as variáveis do Supabase e executar o SQL de instalação que está na pasta <code>supabase</code> do repositório.</p></div>}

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
            {status==='connected'?'Ao vivo':status==='connecting'?'Conectando…':status==='not-configured'?'Não configurado':'Desconectado'}
          </span></div>
        </div>

        <div className="chat-messages" ref={listRef} aria-live="polite" aria-label="Mensagens da sala">
          {status==='connecting' && <div className="chat-empty"><LoaderCircle size={25} className="chat-spin"/><strong>Conectando à comunidade…</strong></div>}
          {status==='not-configured' && <div className="chat-empty"><MessageCircle size={28}/><strong>Seu espaço de conversa</strong><p>Quando o serviço estiver conectado, as mensagens de outras pessoas aparecerão aqui em tempo real.</p></div>}
          {status==='error' && <div className="chat-empty"><WifiOff size={27}/><strong>Não foi possível conectar</strong><p>{error}</p></div>}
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
