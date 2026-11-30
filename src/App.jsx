import React, { useEffect, useMemo, useState } from 'react';
import ChatPage from './ChatPage.jsx';
import { apiRequest } from './netlifyApi.js';
import EmployerPage from './EmployerPage.jsx';
import { jsPDF } from 'jspdf';
import { EDUCATION, ageFromDate, getAge, compatibility, isEligible } from './jobMatching.js';
import {
  Search, MapPin, Clock3, BriefcaseBusiness, GraduationCap, Bookmark, BookmarkCheck,
  ArrowRight, ArrowLeft, Check, CheckCircle2, CircleHelp, Sparkles, UserRound, FileText,
  BookOpen, Send, Home, Menu, X, SlidersHorizontal, Laptop, Building2, CalendarDays,
  Award, ChevronRight, ShieldCheck, Trash2, Pencil, Download, Heart, Target, Lightbulb,
  MessageCircle, Wallet, Clock, CircleCheck, CircleDot, Eye, Users, Star, Plus, LockKeyhole, Wifi, WifiOff, LoaderCircle
} from 'lucide-react';

const PROFILE_KEY = 'startjobs.profile.v1';
const APPLICATIONS_KEY = 'startjobs.applications.v1';
const COMPLETED_KEY = 'startjobs.academy.v1';

const INTERESTS = [
  'Jovem Aprendiz','Auxiliar administrativo','Atendimento ao cliente','Operador de caixa',
  'Estoquista','Repositor','Auxiliar de produção','Tecnologia e informática',
  'Marketing e comunicação','Logística','Vendas','Recepção','Serviços gerais','Outras oportunidades'
];
const AVAILABILITY = ['Manhã','Tarde','Noite','Horário comercial','Finais de semana','Flexibilidade de horários'];

const JOBS = [
  { id:'j1', company:'Nuvem Tecnologia', initials:'NT', color:'#eaf0ff', title:'Jovem Aprendiz — Apoio Administrativo', type:'Jovem Aprendiz', category:'Administrativo', contract:'Aprendiz · 4 horas', salary:'R$ 850–1.050/mês', city:'Porto Alegre, RS', mode:'Presencial', ageMin:14, ageMax:24, education:0, interests:['Jovem Aprendiz','Auxiliar administrativo'], schedule:['Manhã','Tarde'], description:'Apoio às rotinas administrativas, organização de documentos e atendimento interno.', tags:['Sem experiência','Vale-transporte'], featured:true },
  { id:'j2', company:'Conecta Atendimento', initials:'CA', color:'#e5fbf3', title:'Assistente de Atendimento', type:'Júnior', category:'Atendimento', contract:'CLT · Meio período', salary:'R$ 1.350/mês', city:'Porto Alegre, RS', mode:'Híbrido', ageMin:18, ageMax:30, education:2, interests:['Atendimento ao cliente','Vendas'], schedule:['Tarde','Noite'], description:'Atendimento por chat e telefone, registro de solicitações e suporte ao cliente.', tags:['Treinamento pago','Sem experiência'] },
  { id:'j3', company:'Estúdio Ponto Criativo', initials:'PC', color:'#fff2e5', title:'Estágio em Marketing e Conteúdo', type:'Estágio', category:'Marketing', contract:'Estágio · 6 horas', salary:'Bolsa R$ 1.200/mês', city:'Porto Alegre, RS', mode:'Híbrido', ageMin:18, ageMax:26, education:5, interests:['Marketing e comunicação','Tecnologia e informática'], schedule:['Manhã','Tarde'], description:'Criação de conteúdo para redes sociais, pesquisa de tendências e apoio às campanhas.', tags:['Estudantes','Portfólio não obrigatório'] },
  { id:'j4', company:'Mercado do Bairro', initials:'MB', color:'#e9f8e9', title:'Repositor de Mercadorias', type:'Júnior', category:'Comércio', contract:'CLT · Integral', salary:'R$ 1.620/mês', city:'Canoas, RS', mode:'Presencial', ageMin:18, ageMax:35, education:1, interests:['Repositor','Estoquista','Logística'], schedule:['Manhã','Tarde','Horário comercial'], description:'Organização de prateleiras, conferência de produtos e apoio ao estoque.', tags:['Não exige experiência','Benefícios'] },
  { id:'j5', company:'LogSul Operações', initials:'LS', color:'#f0eaff', title:'Auxiliar de Logística', type:'Júnior', category:'Logística', contract:'CLT · Integral', salary:'R$ 1.780/mês', city:'Cachoeirinha, RS', mode:'Presencial', ageMin:18, ageMax:35, education:2, interests:['Logística','Estoquista','Auxiliar de produção'], schedule:['Manhã','Tarde','Noite'], description:'Separação, conferência e movimentação de pedidos em centro de distribuição.', tags:['Treinamento inicial','Refeição no local'] },
  { id:'j6', company:'CodeLab Educação', initials:'CE', color:'#e7f6ff', title:'Estágio em Suporte de TI', type:'Estágio', category:'Tecnologia', contract:'Estágio · 5 horas', salary:'Bolsa R$ 1.400/mês', city:'Remoto · Brasil', mode:'Remoto', ageMin:18, ageMax:28, education:5, interests:['Tecnologia e informática'], schedule:['Manhã','Tarde','Flexibilidade de horários'], description:'Suporte básico a usuários, documentação de chamados e testes de ferramentas.', tags:['100% remoto','Mentoria'] }
,
  { id:'j7', company:'Horizonte Serviços', initials:'HS', color:'#e9f8f0', title:'Jovem Aprendiz — Rotinas de Escritório', type:'Jovem Aprendiz', category:'Administrativo', contract:'Aprendiz · 4 horas', salary:'R$ 780–950/mês', city:'Porto Alegre, RS', mode:'Presencial', ageMin:14, ageMax:24, education:0, interests:['Jovem Aprendiz','Auxiliar administrativo'], schedule:['Manhã','Tarde'], description:'Apoio na organização de arquivos, digitalização de documentos e tarefas administrativas com acompanhamento.', tags:['Sem experiência','Formação profissional'] },
  { id:'j8', company:'Rede Vizinhança', initials:'RV', color:'#fff2e5', title:'Jovem Aprendiz — Atendimento', type:'Jovem Aprendiz', category:'Atendimento', contract:'Aprendiz · 4 horas', salary:'R$ 820–980/mês', city:'Canoas, RS', mode:'Presencial', ageMin:14, ageMax:24, education:0, interests:['Jovem Aprendiz','Atendimento ao cliente'], schedule:['Manhã','Tarde'], description:'Recepção de clientes, organização do espaço e apoio à equipe de atendimento.', tags:['Sem experiência','Vale-transporte'] },
  { id:'j9', company:'Grupo Caminhos', initials:'GC', color:'#eef2ff', title:'Jovem Aprendiz — Logística', type:'Jovem Aprendiz', category:'Logística', contract:'Aprendiz · 4 horas', salary:'R$ 800–960/mês', city:'Porto Alegre, RS', mode:'Presencial', ageMin:16, ageMax:24, education:1, interests:['Jovem Aprendiz','Logística','Estoquista'], schedule:['Manhã','Tarde'], description:'Apoio no controle de materiais, conferência simples e organização de estoque.', tags:['Sem experiência','Treinamento'] },
  { id:'j10', company:'Ponto de Encontro', initials:'PE', color:'#e5fbf3', title:'Estágio em Recursos Humanos', type:'Estágio', category:'Administrativo', contract:'Estágio · 6 horas', salary:'Bolsa R$ 1.250/mês', city:'Porto Alegre, RS', mode:'Híbrido', ageMin:18, ageMax:29, education:5, interests:['Auxiliar administrativo'], schedule:['Manhã','Tarde'], description:'Apoio em triagem de currículos, integração de pessoas e organização de documentos do setor.', tags:['Estudantes','Vale-transporte'] },
  { id:'j11', company:'Norte Contábil', initials:'NC', color:'#e8f3ff', title:'Auxiliar Administrativo Júnior', type:'Júnior', category:'Administrativo', contract:'CLT · Integral', salary:'R$ 1.750/mês', city:'Porto Alegre, RS', mode:'Presencial', ageMin:18, ageMax:35, education:2, interests:['Auxiliar administrativo','Recepção'], schedule:['Manhã','Tarde','Horário comercial'], description:'Lançamento de informações em planilhas, atendimento interno e organização de arquivos.', tags:['Sem experiência','Treinamento inicial'] },
  { id:'j12', company:'Clínica Bem Viver', initials:'BV', color:'#e5f8f7', title:'Recepcionista Júnior', type:'Júnior', category:'Atendimento', contract:'CLT · Integral', salary:'R$ 1.690/mês', city:'Canoas, RS', mode:'Presencial', ageMin:18, ageMax:35, education:2, interests:['Recepção','Atendimento ao cliente'], schedule:['Manhã','Tarde'], description:'Recepção de visitantes, confirmação de horários e orientação inicial ao público.', tags:['Não exige experiência','Benefícios'] },
  { id:'j13', company:'Armazém Central', initials:'AC', color:'#f1edff', title:'Auxiliar de Estoque', type:'Júnior', category:'Logística', contract:'CLT · Integral', salary:'R$ 1.720/mês', city:'Cachoeirinha, RS', mode:'Presencial', ageMin:18, ageMax:40, education:1, interests:['Estoquista','Logística'], schedule:['Manhã','Tarde','Horário comercial'], description:'Recebimento, identificação e organização de mercadorias e apoio em inventários.', tags:['Sem experiência','Refeição no local'] },
  { id:'j14', company:'Comercial Estação', initials:'CE', color:'#fff4e7', title:'Operador(a) de Caixa', type:'Júnior', category:'Comércio', contract:'CLT · Integral', salary:'R$ 1.680/mês', city:'Porto Alegre, RS', mode:'Presencial', ageMin:18, ageMax:40, education:1, interests:['Operador de caixa','Atendimento ao cliente','Vendas'], schedule:['Tarde','Noite','Finais de semana'], description:'Operação de caixa, conferência de pagamentos e atendimento cordial aos clientes.', tags:['Treinamento pago','Benefícios'] },
  { id:'j15', company:'Fábrica Horizonte', initials:'FH', color:'#edf7e8', title:'Auxiliar de Produção', type:'Júnior', category:'Produção', contract:'CLT · Integral', salary:'R$ 1.850/mês', city:'Gravataí, RS', mode:'Presencial', ageMin:18, ageMax:40, education:1, interests:['Auxiliar de produção'], schedule:['Manhã','Tarde','Noite'], description:'Apoio à linha de produção, inspeção visual e organização do ambiente de trabalho.', tags:['Não exige experiência','Transporte fretado'] },
  { id:'j16', company:'Café da Praça', initials:'CP', color:'#fff0e8', title:'Atendente de Cafeteria', type:'Júnior', category:'Atendimento', contract:'CLT · Meio período', salary:'R$ 1.280/mês', city:'Porto Alegre, RS', mode:'Presencial', ageMin:18, ageMax:35, education:1, interests:['Atendimento ao cliente','Vendas'], schedule:['Manhã','Tarde','Finais de semana'], description:'Atendimento no balcão, montagem de pedidos e cuidados com a organização do salão.', tags:['Sem experiência','Escala combinada'] },
  { id:'j17', company:'Byte a Byte', initials:'BB', color:'#e8f4ff', title:'Assistente de Suporte de TI', type:'Júnior', category:'Tecnologia', contract:'CLT · Integral', salary:'R$ 2.050/mês', city:'Remoto · Brasil', mode:'Remoto', ageMin:18, ageMax:32, education:2, interests:['Tecnologia e informática'], schedule:['Manhã','Tarde','Flexibilidade de horários'], description:'Atendimento de chamados, configuração básica de equipamentos e orientação a usuários.', tags:['Remoto','Treinamento técnico'] },
  { id:'j18', company:'Ateliê Vértice', initials:'AV', color:'#f6eaff', title:'Estágio em Design Gráfico', type:'Estágio', category:'Marketing', contract:'Estágio · 5 horas', salary:'Bolsa R$ 1.300/mês', city:'Porto Alegre, RS', mode:'Híbrido', ageMin:18, ageMax:28, education:5, interests:['Marketing e comunicação'], schedule:['Manhã','Tarde'], description:'Criação de peças digitais, organização de arquivos e apoio à identidade visual de projetos.', tags:['Portfólio desejável','Estudantes'] },
  { id:'j19', company:'Sabor Caseiro', initials:'SC', color:'#fff3e5', title:'Auxiliar de Cozinha', type:'Júnior', category:'Serviços', contract:'CLT · Integral', salary:'R$ 1.740/mês', city:'Porto Alegre, RS', mode:'Presencial', ageMin:18, ageMax:40, education:0, interests:['Serviços gerais','Outras oportunidades'], schedule:['Manhã','Tarde','Noite'], description:'Pré-preparo de alimentos, higienização de utensílios e organização da cozinha.', tags:['Sem experiência','Refeição no local'] },
  { id:'j20', company:'Expresso Sul', initials:'ES', color:'#eaf0ff', title:'Auxiliar de Expedição', type:'Júnior', category:'Logística', contract:'CLT · Integral', salary:'R$ 1.900/mês', city:'Canoas, RS', mode:'Presencial', ageMin:18, ageMax:38, education:1, interests:['Logística','Estoquista'], schedule:['Manhã','Tarde','Noite'], description:'Separação, embalagem e conferência de pedidos antes do envio.', tags:['Não exige experiência','Vale-transporte'] },
  { id:'j21', company:'Viva Mais Varejo', initials:'VM', color:'#e8f8ed', title:'Assistente de Vendas', type:'Júnior', category:'Comércio', contract:'CLT · Integral', salary:'R$ 1.780/mês + comissão', city:'Porto Alegre, RS', mode:'Presencial', ageMin:18, ageMax:35, education:1, interests:['Vendas','Atendimento ao cliente'], schedule:['Tarde','Noite','Finais de semana'], description:'Apoio aos clientes na escolha de produtos, reposição e organização da área de vendas.', tags:['Treinamento','Comissão'] },
  { id:'j22', company:'Estúdio Ideia Aberta', initials:'IA', color:'#f1edff', title:'Assistente de Conteúdo Digital', type:'Júnior', category:'Marketing', contract:'CLT · Meio período', salary:'R$ 1.500/mês', city:'Remoto · Brasil', mode:'Remoto', ageMin:18, ageMax:30, education:2, interests:['Marketing e comunicação','Tecnologia e informática'], schedule:['Manhã','Tarde','Flexibilidade de horários'], description:'Pesquisa de pautas, revisão simples de textos e programação de publicações para redes sociais.', tags:['Remoto','Portfólio não obrigatório'] },
  { id:'j23', company:'Sul Eventos', initials:'SE', color:'#fff0e8', title:'Auxiliar de Eventos — Contrato Temporário', type:'Temporário', category:'Serviços', contract:'Temporário · 3 meses', salary:'R$ 1.650/mês', city:'Porto Alegre, RS', mode:'Presencial', ageMin:18, ageMax:35, education:1, interests:['Atendimento ao cliente','Serviços gerais','Outras oportunidades'], schedule:['Tarde','Noite','Finais de semana'], description:'Apoio na recepção de participantes, organização de espaços e suporte durante eventos.', tags:['Contrato de 3 meses','Treinamento inicial'] }
];

const COURSES = [
  { id:'interview', icon:MessageCircle, title:'Sua primeira entrevista', time:'5 min', category:'Entrevista', text:'Pesquise a empresa, chegue com alguns minutos de antecedência e prepare exemplos de situações em que você demonstrou responsabilidade, curiosidade ou trabalho em equipe.', tips:['Conte um pouco sobre você com naturalidade.','Se não souber algo, demonstre vontade de aprender.','Prepare uma pergunta sobre a rotina da vaga.'] },
  { id:'clothes', icon:Users, title:'Como se vestir para a entrevista', time:'3 min', category:'Carreira', text:'Escolha roupas limpas, confortáveis e adequadas ao ambiente. Você não precisa comprar algo novo: uma apresentação organizada e autêntica já faz diferença.', tips:['Prefira peças confortáveis e discretas.','Cuide da higiene e da apresentação.','Adapte a escolha ao tipo de empresa.'] },
  { id:'rights', icon:ShieldCheck, title:'Conheça seus direitos no trabalho', time:'7 min', category:'Direitos', text:'Jornada, remuneração, descanso e segurança são direitos importantes. Jovens aprendizes têm contrato especial, formação técnico-profissional e regras próprias de proteção.', tips:['Peça uma cópia do contrato.','Confira jornada, salário e benefícios.','Em caso de dúvida, procure canais oficiais como o Ministério do Trabalho.'] }
];

const emptyProfile = {
  fullName:'', birthDate:'', age:'', city:'', state:'RS', neighborhood:'', phone:'', email:'',
  firstJob:'Sim', experience:'Não', working:'Não', workType:'Meio período',
  education:'Ensino médio completo', interests:['Jovem Aprendiz','Auxiliar administrativo'],
  availability:['Manhã','Tarde'], goal:'', salary:'', onsite:'Sim', remote:'Sim', otherRegion:'Não',
  consent:false, skipped:false
};

function safeRead(key, fallback) {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
}

function App() {
  const [profile, setProfile] = useState(() => safeRead(PROFILE_KEY, null));
  const [tab, setTab] = useState('Vagas');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Todas');
  const [cityFilter, setCityFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('Todas');
  const [minSalary, setMinSalary] = useState('');
  const [saved, setSaved] = useState(() => safeRead('startjobs.saved.v1', []));
  const [applications, setApplications] = useState(() => safeRead(APPLICATIONS_KEY, []));
  const [completed, setCompleted] = useState(() => safeRead(COMPLETED_KEY, []));
  const [modalOpen, setModalOpen] = useState(() => !safeRead(PROFILE_KEY, null));
  const [editing, setEditing] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [resume, setResume] = useState({ courses:'', skills:'Comunicação, pontualidade, organização', projects:'', objective:'', template:'classico' });
  const [databaseLoaded, setDatabaseLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiRequest('data');
        if (!active) return;
        if (data.profile) setProfile(data.profile);
        if (Array.isArray(data.savedJobs)) setSaved(data.savedJobs);
        if (Array.isArray(data.applications)) setApplications(data.applications);
        if (Array.isArray(data.completedCourses)) setCompleted(data.completedCourses);
        if (Array.isArray(data.resumes) && data.resumes[0]) setResume(data.resumes[0]);
        setModalOpen(!data.profile);
      } catch (error) {
        console.info('StartJobs: usando armazenamento local enquanto o banco não estiver disponível.', error.message);
      } finally { if (active) setDatabaseLoaded(true); }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!databaseLoaded) return undefined;
    const payload = { profile, savedJobs:saved, applications, completedCourses:completed, resumes:[resume] };
    const timer = setTimeout(() => {
      apiRequest('data', { method:'PUT', body:JSON.stringify(payload) }).catch(error => {
        console.info('StartJobs: não foi possível sincronizar com o Netlify Database.', error.message);
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [databaseLoaded, profile, saved, applications, completed, resume]);

  useEffect(() => { if (profile) localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); }, [profile]);
  useEffect(() => { localStorage.setItem('startjobs.saved.v1', JSON.stringify(saved)); }, [saved]);
  useEffect(() => { localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(applications)); }, [applications]);
  useEffect(() => { localStorage.setItem(COMPLETED_KEY, JSON.stringify(completed)); }, [completed]);

  const eligibleJobs = useMemo(() => JOBS.filter(job => isEligible(job, profile || emptyProfile)), [profile]);
  const visibleJobs = useMemo(() => eligibleJobs.filter(job => {
    const text = [job.title,job.company,job.city,job.type,...job.interests].join(' ').toLowerCase();
    const matchesText = text.includes(query.toLowerCase());
    const matchesCity = !cityFilter.trim() || job.city.toLowerCase().includes(cityFilter.trim().toLowerCase());
    const matchesMode = modeFilter === 'Todas' || job.mode === modeFilter;
    const salaryValues = (job.salary.match(/\d[\d.]*/g) || []).map(value => Number(value.replace(/\./g,''))).filter(Number.isFinite);
    const matchesSalary = !minSalary || (salaryValues.length > 0 && salaryValues[salaryValues.length-1] >= Number(minSalary));
    const matchesFilter = filter === 'Todas' ||
      (filter === 'Salvas' && saved.includes(job.id)) ||
      (filter === 'Remoto' && job.mode === 'Remoto') ||
      (filter === 'Jovem Aprendiz' && job.type === 'Jovem Aprendiz') ||
      (filter === 'Estágio' && job.type === 'Estágio') ||
      (filter === 'CLT' && job.contract.includes('CLT')) ||
      (filter === 'Temporário' && job.contract.includes('Temporário')) ||
      (['Administrativo','Atendimento','Comércio','Logística','Marketing','Produção','Serviços','Tecnologia'].includes(filter) && job.category === filter) ||
      (filter === 'Sem experiência' && job.tags.some(t => /sem experiência|não exige experiência/i.test(t)));
    return matchesText && matchesFilter && matchesCity && matchesMode && matchesSalary;
  }).sort((a,b) => compatibility(b,profile || emptyProfile)-compatibility(a,profile || emptyProfile)), [eligibleJobs,query,filter,profile,saved,cityFilter,modeFilter,minSalary]);

  function apply(job) {
    if (applications.some(a => a.jobId === job.id)) return;
    setApplications(prev => [{ id:Date.now(), jobId:job.id, status:'Enviada', date:new Date().toLocaleDateString('pt-BR'), history:[{status:'Enviada',at:new Date().toISOString()}] },...prev]);
  }
  function updateApplicationStatus(id,status) {
    setApplications(prev => prev.map(item => item.id!==id ? item : ({...item,status,history:[...(item.history||[{status:item.status,at:new Date().toISOString()}]),{status,at:new Date().toISOString()}]})));
  }
  function updateProfile(next) { setProfile(next); setModalOpen(false); setEditing(false); }
  function deleteData() {
    if (!window.confirm('Tem certeza de que deseja excluir os dados salvos neste navegador?')) return;
    [PROFILE_KEY,APPLICATIONS_KEY,COMPLETED_KEY,'startjobs.saved.v1'].forEach(k => localStorage.removeItem(k));
    apiRequest('data', { method:'DELETE' }).catch(error => console.warn('Não foi possível excluir os dados na nuvem:', error.message));
    setProfile(null); setApplications([]); setCompleted([]); setSaved([]); setResume({ courses:'', skills:'Comunicação, pontualidade, organização', projects:'', objective:'', template:'classico' }); setModalOpen(true);
  }
  function generatePdf() {
    const doc = new jsPDF();
    const name = profile?.fullName || 'Meu currículo';
    let y = 20;
    const palette = resume.template==='moderno' ? [37,99,235] : resume.template==='minimalista' ? [65,75,90] : [25,55,105];
    if (resume.template==='moderno') { doc.setFillColor(...palette); doc.rect(0,0,210,38,'F'); doc.setTextColor(255,255,255); }
    else doc.setTextColor(...palette);
    doc.setFont('helvetica','bold'); doc.setFontSize(22); doc.text(name,20,resume.template==='moderno'?23:y); y = resume.template==='moderno'?46:30;
    doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(75,85,99);
    doc.text([profile?.email,profile?.phone,[profile?.city,profile?.state].filter(Boolean).join(' - ')].filter(Boolean).join('  |  '),20,y); y += 13;
    const section = (title,body) => { if (!body) return; doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(37,99,235); doc.text(title,20,y); y+=7; doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(45,55,72); const lines=doc.splitTextToSize(body,170); doc.text(lines,20,y); y+=lines.length*5+8; };
    section('OBJETIVO PROFISSIONAL',resume.objective || profile?.goal || 'Busco minha primeira oportunidade para aprender, contribuir e desenvolver minhas habilidades.');
    section('FORMAÇÃO',profile?.education);
    section('CURSOS',resume.courses);
    section('HABILIDADES',resume.skills);
    section('PROJETOS E ATIVIDADES',resume.projects);
    doc.save('curriculo-startjobs.pdf');
  }

  const nav = [
    {name:'Vagas',icon:Search},{name:'Bate-papo',icon:MessageCircle},{name:'Candidaturas',icon:Send},{name:'Empresas',icon:Building2},{name:'Aprender',icon:BookOpen},{name:'Perfil',icon:UserRound}
  ];

  return <div className="app-shell">
    <header className="topbar">
      <button className="brand" onClick={()=>setTab('Vagas')} aria-label="Ir para vagas"><span className="brand-mark"><Sparkles size={19}/></span><span>Start<span>Jobs</span></span></button>
      <nav className="desktop-nav" aria-label="Navegação principal">{nav.map(item=><button key={item.name} className={tab===item.name?'nav-link active':'nav-link'} onClick={()=>setTab(item.name)}><item.icon size={17}/>{item.name}</button>)}</nav>
      <div className="top-actions"><span className="welcome-mini">{profile?.fullName ? 'Olá, '+profile.fullName.split(' ')[0] : 'Boas-vindas!'}</span><button className="avatar" onClick={()=>setTab('Perfil')} aria-label="Abrir perfil">{profile?.fullName?.[0]?.toUpperCase() || <UserRound size={18}/>}</button><button className="mobile-menu-btn" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Abrir menu">{mobileMenu?<X/>:<Menu/>}</button></div>
    </header>
    {mobileMenu && <div className="mobile-menu">{nav.map(item=><button key={item.name} onClick={()=>{setTab(item.name);setMobileMenu(false)}}><item.icon size={18}/>{item.name}</button>)}</div>}

    <main className="main-content">
      {tab==='Vagas' && <section>
        <div className="hero">
          <div className="hero-copy"><span className="eyebrow"><Sparkles size={14}/> SEU FUTURO COMEÇA AQUI</span><h1>Seu primeiro passo<br/><span>para o mercado de trabalho.</span></h1><p>Oportunidades pensadas para quem está começando. Descubra vagas que combinam com você e dê o próximo passo com confiança.</p><button className="hero-cta" onClick={()=>setTab('Perfil')}>Completar meu perfil <ArrowRight size={17}/></button></div>
          <div className="hero-art"><div className="art-orbit orbit-one"></div><div className="art-orbit orbit-two"></div><div className="art-card"><div className="art-check"><Check size={22}/></div><strong>Novas possibilidades</strong><span>Uma oportunidade de cada vez.</span><div className="art-progress"><i/></div><small>Seu caminho está começando</small></div><div className="floating-star"><Star size={18} fill="currentColor"/></div></div>
        </div>
        <div className="section-heading"><div><span className="eyebrow blue">OPORTUNIDADES PARA VOCÊ</span><h2>Encontre sua próxima oportunidade</h2><p>{profile?.fullName ? 'Vagas selecionadas com base no seu perfil.' : 'Explore oportunidades de entrada e encontre seu caminho.'}</p></div><span className="demo-label"><CircleDot size={13}/> Vagas demonstrativas</span></div>
        <div className="search-panel"><div className="search-input"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cargo, empresa ou palavra-chave" aria-label="Buscar vagas"/></div><div className="advanced-search"><label><MapPin size={15}/><input value={cityFilter} onChange={e=>setCityFilter(e.target.value)} placeholder="Cidade ou região" aria-label="Filtrar por cidade"/></label><label><Laptop size={15}/><select value={modeFilter} onChange={e=>setModeFilter(e.target.value)} aria-label="Modalidade"><option>Todas</option><option>Remoto</option><option>Híbrido</option><option>Presencial</option></select></label><label className="salary-filter">R$<input type="number" min="0" value={minSalary} onChange={e=>setMinSalary(e.target.value)} placeholder="Salário mínimo" aria-label="Salário mínimo"/></label></div><div className="filter-heading">Explore por modalidade, contrato ou área profissional</div><div className="filter-row">{['Todas','Salvas','Jovem Aprendiz','Estágio','CLT','Temporário','Remoto','Sem experiência','Administrativo','Atendimento','Comércio','Logística','Marketing','Produção','Serviços','Tecnologia'].map(f=><button key={f} className={filter===f?'filter-chip selected':'filter-chip'} onClick={()=>setFilter(f)}>{f}</button>)}</div><div className="results-summary"><strong>{visibleJobs.length} {visibleJobs.length===1?'oportunidade encontrada':'oportunidades encontradas'}</strong><span>Use os filtros para explorar por área, modalidade ou contrato.</span></div></div>
        <div className="jobs-layout"><div className="job-list">{visibleJobs.map(job=><JobCard key={job.id} job={job} match={compatibility(job,profile||emptyProfile)} saved={saved.includes(job.id)} applied={applications.some(a=>a.jobId===job.id)} onSave={()=>setSaved(s=>s.includes(job.id)?s.filter(x=>x!==job.id):[...s,job.id])} onApply={()=>apply(job)}/>)}
          {!visibleJobs.length && <div className="empty-state"><Search size={30}/><h3>Nenhuma vaga encontrada</h3><p>Tente mudar os filtros ou usar outros termos de busca.</p><button className="secondary-btn" onClick={()=>{setFilter('Todas');setQuery('');setCityFilter('');setModeFilter('Todas');setMinSalary('')}}>Limpar filtros</button></div>}
        </div><aside className="side-column"><div className="side-card profile-progress"><div className="side-card-title"><h3>Seu perfil</h3><span className="tiny-icon"><Target size={17}/></span></div><div className="progress-ring"><strong>{profile?.fullName? '75':'25'}%</strong></div><p>{profile?.fullName?'Você está no caminho certo!':'Complete seu perfil para receber recomendações melhores.'}</p><button className="text-action" onClick={()=>{setEditing(true);setModalOpen(true)}}> {profile?.fullName?'Editar perfil':'Começar agora'} <ArrowRight size={15}/></button></div><div className="side-card tip-card"><div className="tip-icon"><Lightbulb size={19}/></div><span className="eyebrow blue">DICA DE CARREIRA</span><h3>Você não precisa ter experiência para começar.</h3><p>Projetos pessoais, cursos e vontade de aprender também contam no seu currículo.</p><button className="text-action" onClick={()=>setTab('Aprender')}>Explorar dicas <ArrowRight size={15}/></button></div><div className="trust-note"><ShieldCheck size={18}/><span>Seus dados são seus. Você controla suas informações e pode excluí-las quando quiser.</span></div></aside></div>
      </section>}

      {tab==='Bate-papo' && <ChatPage profile={profile}/>}
      {tab==='Empresas' && <EmployerPage/>}

      {tab==='Candidaturas' && <section className="page-section"><div className="page-intro"><span className="eyebrow blue">ACOMPANHE SEU CAMINHO</span><h1>Minhas candidaturas</h1><p>Um passo de cada vez. Acompanhe suas oportunidades e saiba o que fazer em cada etapa.</p></div>{applications.length===0?<div className="empty-state large"><div className="empty-illustration"><Send size={28}/></div><h3>Sua próxima oportunidade começa aqui</h3><p>Quando você se candidatar a uma vaga, poderá acompanhar o andamento por aqui.</p><button className="primary-btn" onClick={()=>setTab('Vagas')}>Explorar vagas <ArrowRight size={16}/></button></div>:<div className="application-list">{applications.map(app=>{const job=JOBS.find(j=>j.id===app.jobId);return <div className="application-card" key={app.id}><div className="application-head"><div className="company-logo" style={{background:job?.color}}>{job?.initials}</div><div className="application-title"><h3>{job?.title}</h3><p>{job?.company} · Candidatura de {app.date}</p></div><span className="status-pill"><span/> {app.status}</span></div><label className="application-status-control">Atualizar etapa (demonstração)<select value={app.status==='Enviado'?'Enviada':app.status} onChange={e=>updateApplicationStatus(app.id,e.target.value)}><option>Enviada</option><option>Em análise</option><option>Entrevista</option><option>Aprovada</option><option>Recusada</option></select></label><div className="application-history"><strong>Histórico de movimentações</strong>{(app.history||[{status:app.status,at:new Date().toISOString()}]).slice().reverse().map((event,index)=><div key={index}><span/>{event.status}<time>{new Date(event.at).toLocaleString('pt-BR')}</time></div>)}</div><div className="timeline">{['Enviada','Em análise','Entrevista','Resultado'].map((s,i)=>{const order=['Enviada','Em análise','Entrevista','Aprovada','Recusada'].indexOf(app.status);const done=app.status==='Recusada'?i<3:order>=i;return <div className={'timeline-step '+(done?'done':'')} key={s}><span className="timeline-dot">{done?<Check size={12}/>:i+1}</span><small>{s}</small></div>})}</div><div className="application-tip"><Lightbulb size={17}/><p><strong>Dica:</strong> {app.status==='Enviada'?'Continue acompanhando seu e-mail e telefone. Aproveite para pesquisar sobre a empresa e preparar uma breve apresentação.':'Prepare-se para a próxima etapa e mantenha seus dados de contato atualizados.'}</p></div></div>})}</div>}</section>}

      {tab==='Aprender' && <section className="page-section"><div className="academy-banner"><div><span className="eyebrow mint">START ACADEMY</span><h1>Aprenda hoje.<br/>Prepare-se para amanhã.</h1><p>Conteúdos rápidos e práticos para você chegar mais confiante à sua primeira oportunidade.</p></div><div className="academy-badge"><GraduationCap size={42}/><span>Aprender<br/>transforma</span></div></div><div className="section-heading compact"><div><h2>Trilhas para começar bem</h2><p>Aprenda no seu ritmo. Cada conteúdo concluído aproxima você do seu objetivo.</p></div><span className="completion-count">{completed.length} de {COURSES.length} concluídos</span></div><div className="course-grid">{COURSES.map(course=><CourseCard key={course.id} course={course} done={completed.includes(course.id)} onComplete={()=>setCompleted(p=>p.includes(course.id)?p.filter(x=>x!==course.id):[...p,course.id])}/>)}</div>{completed.length===COURSES.length && <div className="congrats"><Award size={24}/><div><strong>Parabéns! Você conquistou o selo Candidato Preparado.</strong><p>Seu empenho merece reconhecimento. O selo já aparece no seu perfil.</p></div><button className="text-action" onClick={()=>setTab('Perfil')}>Ver perfil <ArrowRight size={15}/></button></div>}</section>}

      {tab==='Perfil' && <section className="page-section"><div className="page-intro profile-intro"><div><span className="eyebrow blue">SUA JORNADA PROFISSIONAL</span><h1>Meu perfil</h1><p>Apresente quem você é e o que deseja construir.</p></div><button className="secondary-btn" onClick={()=>{setEditing(true);setModalOpen(true)}}><Pencil size={16}/> Editar perfil</button></div><div className="profile-grid"><div className="profile-main-card"><div className="profile-cover"></div><div className="profile-identity"><div className="profile-avatar">{profile?.fullName?.[0]?.toUpperCase()||<UserRound size={28}/>}</div><div><h2>{profile?.fullName||'Seu nome aparecerá aqui'}</h2><p>{profile?.city?[profile.city,profile.state].filter(Boolean).join(' · '):'Adicione sua localização'}</p></div></div><div className="profile-details"><div className="detail-block"><h3>Sobre mim</h3><p>{profile?.goal||'Conte um pouco sobre seus objetivos profissionais e o que gostaria de aprender.'}</p></div><div className="detail-block"><h3>Formação</h3><p><GraduationCap size={16}/>{profile?.education||'Escolaridade não informada'}</p></div><div className="detail-block"><h3>Áreas de interesse</h3><div className="tag-list">{(profile?.interests||[]).map(x=><span className="soft-tag" key={x}>{x}</span>)}</div></div><div className="detail-block"><h3>Disponibilidade</h3><div className="tag-list">{(profile?.availability||[]).map(x=><span className="soft-tag green-tag" key={x}>{x}</span>)}</div></div></div></div><div className="profile-side"><div className="side-card"><div className="side-card-title"><h3>Conquistas</h3><Award size={19} color="#10b981"/></div>{completed.length===COURSES.length?<div className="earned-badge"><div><Award size={26}/></div><strong>Candidato Preparado</strong><small>Start Academy · Concluído</small></div>:<div className="locked-badge"><LockKeyhole size={22}/><p>Conclua os conteúdos da Start Academy para conquistar seu primeiro selo.</p><button className="text-action" onClick={()=>setTab('Aprender')}>Ir para Aprender <ArrowRight size={14}/></button></div>}</div><div className="side-card"><div className="side-card-title"><h3>Meu currículo</h3><FileText size={19} color="#2563eb"/></div><p className="muted">Crie um currículo com seus estudos, habilidades e projetos.</p><button className="primary-btn full" onClick={()=>setResumeOpen(true)}><FileText size={16}/> Criar meu currículo</button></div><div className="side-card privacy-card"><h3>Privacidade e dados</h3><p>Os dados deste protótipo ficam armazenados apenas neste navegador.</p><button className="danger-action" onClick={deleteData}><Trash2 size={15}/> Excluir meus dados</button></div></div></div></section>}
    </main>
    <footer className="footer"><span>© 2026 StartJobs</span><span>Seu primeiro passo merece ser especial. <Heart size={13} fill="currentColor"/></span><button onClick={()=>setTab('Perfil')}>Privacidade e perfil</button></footer>

    {modalOpen && <OnboardingModal initial={profile||emptyProfile} editing={editing} onClose={()=>{if(profile){setModalOpen(false);setEditing(false)}}} onSave={updateProfile}/>}
    {resumeOpen && <ResumeModal profile={profile||emptyProfile} resume={resume} setResume={setResume} onClose={()=>setResumeOpen(false)} onGenerate={generatePdf}/>}
  </div>;
}

function JobCard({job,match,saved,applied,onSave,onApply}) {
  return <article className="job-card"><div className="job-top"><div className="company-logo" style={{background:job.color}}>{job.initials}</div><div className="job-company"><span>{job.company}</span><h3>{job.title}</h3></div><button className="save-btn" onClick={onSave} aria-label={saved?'Remover dos salvos':'Salvar vaga'}>{saved?<BookmarkCheck size={19}/>:<Bookmark size={19}/>}</button></div><div className="job-meta"><span><BriefcaseBusiness size={14}/>{job.type}</span><span><MapPin size={14}/>{job.city}</span><span>{job.mode==='Remoto'?<Laptop size={14}/>:<Building2 size={14}/>}{job.mode}</span></div><p className="job-description">{job.description}</p><div className="job-tags">{job.tags.map(t=><span key={t}>{t}</span>)}</div><div className="job-bottom"><div><strong>{job.salary}</strong><small><Clock3 size={13}/>{job.contract}</small></div><div className="job-actions"><span className="match-pill"><Sparkles size={13}/>{match}% match</span><button className={applied?'applied-btn':'apply-btn'} disabled={applied} onClick={onApply}>{applied?<><Check size={15}/> Enviada</>:'Candidatar-se'}</button></div></div></article>;
}

function CourseCard({course,done,onComplete}) {
  const Icon=course.icon;
  return <article className="course-card"><div className="course-icon"><Icon size={22}/></div><div className="course-meta"><span>{course.category}</span><small><Clock size={13}/>{course.time}</small></div><h3>{course.title}</h3><p>{course.text}</p><ul>{course.tips.map(t=><li key={t}>{t}</li>)}</ul><button className={done?'course-done':'course-button'} onClick={onComplete}>{done?<><CheckCircle2 size={16}/> Concluído</>:<>Marcar como concluído <ArrowRight size={15}/></>}</button></article>;
}

function OnboardingModal({initial,editing,onClose,onSave}) {
  const [step,setStep]=useState(0);
  const [data,setData]=useState({...emptyProfile,...initial});
  const [error,setError]=useState('');
  const [showSkip,setShowSkip]=useState(false);
  const steps=['Pessoal','Trabalho','Formação','Interesses','Horários','Objetivos'];
  const age=Number(ageFromDate(data.birthDate)||0);
  function change(key,value){setData(p=>({...p,[key]:value,...(key==='birthDate'?{age:ageFromDate(value)}:{})}));}
  function toggle(key,value){setData(p=>({...p,[key]:p[key].includes(value)?p[key].filter(x=>x!==value):[...p[key],value]}));}
  function validate() {
    if(step===0 && (!data.fullName.trim()||!data.birthDate||!data.city.trim()||!data.phone.trim()||!data.email.trim())) return 'Preencha nome, nascimento, cidade, telefone e e-mail para continuar.';
    if(step===0 && !/^\S+@\S+\.\S+$/.test(data.email)) return 'Confira se o e-mail está correto.';
    if(step===0 && (!age||age<14||age>100)) return 'Informe uma data de nascimento válida.';
    if(step===3 && data.interests.length===0) return 'Escolha pelo menos uma área de interesse.';
    if(step===4 && data.availability.length===0) return 'Escolha pelo menos um horário disponível.';
    if(step===5 && !data.consent) return 'Precisamos do seu consentimento para salvar as informações do perfil.';
    return '';
  }
  function next(){const e=validate();if(e){setError(e);return;}setError('');if(step<5)setStep(s=>s+1);else onSave({...data,age:String(age),skipped:false});}
  function skip(){onSave({...emptyProfile,skipped:true,consent:false});}
  const field=(label,key,placeholder='',type='text')=><label className="field"><span>{label}</span><input type={type} value={data[key]||''} placeholder={placeholder} onChange={e=>change(key,e.target.value)}/></label>;
  const choices=(key,values)=><div className="choice-grid">{values.map(v=><button type="button" key={v} className={data[key].includes(v)?'choice selected':'choice'} onClick={()=>toggle(key,v)}>{data[key].includes(v)&&<Check size={14}/>}{v}</button>)}</div>;
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="onboard-title"><div className="onboard-modal"><div className="modal-head"><div className="modal-brand"><span className="brand-mark"><Sparkles size={16}/></span> StartJobs</div><button className="close-modal" onClick={onClose} aria-label="Fechar" disabled={!editing&&!initial.fullName}><X size={20}/></button></div><div className="onboard-content"><div className="onboard-welcome"><span className="eyebrow blue">{editing?'SEU PERFIL':'VAMOS COMEÇAR?'}</span><h2 id="onboard-title">{editing?'Atualize suas informações':'Vamos encontrar uma vaga com a sua cara!'}</h2><p>{editing?'Você pode atualizar seus dados sempre que precisar.':'Conte um pouquinho sobre você. São só algumas etapas e isso ajuda a encontrar oportunidades compatíveis.'}</p></div><div className="stepper">{steps.map((s,i)=><div key={s} className={'stepper-item '+(i===step?'current':i<step?'passed':'')}><span>{i<step?<Check size={12}/>:i+1}</span><small>{s}</small></div>)}</div><div className="step-progress"><i style={{width:((step+1)/6*100)+'%'}}/></div>
    {step===0&&<div className="form-step"><h3>Primeiro, como podemos te chamar?</h3><div className="form-grid">{field('Nome completo *','fullName','Seu nome e sobrenome')}{field('Data de nascimento *','birthDate','','date')}<label className="field"><span>Idade</span><input type="number" value={age || ''} readOnly aria-readonly="true" placeholder="Calculada pela data de nascimento"/></label>{field('Cidade *','city','Ex.: Porto Alegre') }<label className="field"><span>Estado</span><select value={data.state} onChange={e=>change('state',e.target.value)}>{['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'].map(s=><option key={s}>{s}</option>)}</select></label>{field('Bairro','neighborhood','Seu bairro')}{field('Telefone ou WhatsApp *','phone','(00) 00000-0000','tel')}{field('E-mail *','email','voce@email.com','email')}</div></div>}
    {step===1&&<div className="form-step"><h3>Queremos entender seu momento profissional.</h3><div className="question"><strong>Você está procurando seu primeiro emprego?</strong><RadioChoices value={data.firstJob} onChange={v=>change('firstJob',v)} options={['Sim','Não']}/></div><div className="question"><strong>Já teve alguma experiência profissional?</strong><RadioChoices value={data.experience} onChange={v=>change('experience',v)} options={['Sim','Não']}/></div><div className="question"><strong>Está trabalhando atualmente?</strong><RadioChoices value={data.working} onChange={v=>change('working',v)} options={['Sim','Não']}/></div><div className="question"><strong>Que tipo de oportunidade procura?</strong><RadioChoices value={data.workType} onChange={v=>change('workType',v)} options={['Temporário','Meio período','Período integral']}/></div></div>}
    {step===2&&<div className="form-step"><h3>Qual é sua formação escolar?</h3><p className="step-hint">Escolha a opção que melhor representa sua escolaridade atual.</p><div className="education-options">{EDUCATION.map(e=><button key={e} className={data.education===e?'education-option selected':'education-option'} onClick={()=>change('education',e)}><GraduationCap size={18}/>{e}{data.education===e&&<CheckCircle2 size={17}/>}</button>)}</div></div>}
    {step===3&&<div className="form-step"><h3>O que desperta seu interesse?</h3><p className="step-hint">Você pode escolher mais de uma área.</p>{choices('interests',INTERESTS)}</div>}
    {step===4&&<div className="form-step"><h3>Quando você pode trabalhar?</h3><p className="step-hint">Selecione todos os horários em que teria disponibilidade.</p>{choices('availability',AVAILABILITY)}</div>}
    {step===5&&<div className="form-step"><h3>Vamos falar sobre seus objetivos.</h3><div className="form-grid">{field('Pretensão salarial','salary','Ex.: A combinar ou R$ 1.500') }<label className="field full-field"><span>O que você espera encontrar no seu primeiro emprego?</span><textarea value={data.goal} onChange={e=>change('goal',e.target.value)} placeholder="Quero aprender, desenvolver minhas habilidades..." rows="3"/></label></div><div className="question"><strong>Aceitaria trabalhar presencialmente?</strong><RadioChoices value={data.onsite} onChange={v=>change('onsite',v)} options={['Sim','Não']}/></div><div className="question"><strong>Aceitaria trabalhar remotamente?</strong><RadioChoices value={data.remote} onChange={v=>change('remote',v)} options={['Sim','Não']}/></div><div className="question"><strong>Tem disponibilidade para trabalhar em outra região?</strong><RadioChoices value={data.otherRegion} onChange={v=>change('otherRegion',v)} options={['Sim','Não']}/></div><label className="consent-check"><input type="checkbox" checked={data.consent} onChange={e=>change('consent',e.target.checked)}/><span>Concordo com o uso destas informações para personalizar recomendações de vagas, conforme o aviso de privacidade. Posso solicitar a exclusão dos meus dados a qualquer momento. *</span></label><p className="privacy-caption"><LockKeyhole size={13}/> Seus dados ficam neste navegador neste protótipo e não são enviados a empresas.</p></div>}
    {error&&<div className="form-error" role="alert"><CircleHelp size={16}/>{error}</div>}<div className="modal-footer"><button className="back-btn" onClick={()=>{setError('');step===0?onClose():setStep(s=>s-1)}}><ArrowLeft size={16}/>{step===0?'Cancelar':'Voltar'}</button><div className="footer-right">{!editing&&<button className="skip-btn" onClick={()=>setShowSkip(true)}>Pular por enquanto</button>}<button className="primary-btn" onClick={next}>{step===5?'Salvar meu perfil':'Continuar'}<ArrowRight size={16}/></button></div></div>
    {showSkip&&<div className="skip-confirm"><p>Você pode explorar as vagas sem preencher o perfil. Algumas recomendações ficarão menos personalizadas.</p><div><button onClick={()=>setShowSkip(false)}>Continuar cadastro</button><button className="primary-btn" onClick={skip}>Explorar vagas</button></div></div>}
    </div></div></div>;
}

function RadioChoices({value,onChange,options}) {
  return <div className="radio-row">{options.map(o=><button key={o} type="button" className={value===o?'radio-choice checked':'radio-choice'} onClick={()=>onChange(o)}>{value===o?<span className="radio-dot active"/>:<span className="radio-dot"/>}{o}</button>)}</div>;
}

function ResumeModal({profile,resume,setResume,onClose,onGenerate}) {
  const set=(k,v)=>setResume(p=>({...p,[k]:v}));
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="resume-title"><div className="resume-modal"><div className="modal-head"><div><span className="eyebrow blue">CONSTRUTOR DE CURRÍCULO</span><h2 id="resume-title">Seu talento merece ser apresentado.</h2></div><button className="close-modal" onClick={onClose}><X/></button></div><p className="muted">Não tem experiência formal? Tudo bem! Destaque sua formação, cursos, habilidades e projetos.</p><div className="resume-preview"><div className="resume-name">{profile.fullName||'Seu nome completo'}</div><small>{[profile.email,profile.phone,profile.city].filter(Boolean).join(' · ')}</small><div className="resume-divider"/><strong>OBJETIVO PROFISSIONAL</strong><p>{resume.objective||profile.goal||'Seu objetivo profissional aparecerá aqui.'}</p><strong>FORMAÇÃO</strong><p>{profile.education||'Sua escolaridade'}</p><strong>HABILIDADES</strong><p>{resume.skills}</p></div><div className="resume-fields"><label className="field"><span>Modelo do currículo</span><select value={resume.template||'classico'} onChange={e=>set('template',e.target.value)}><option value="classico">Clássico</option><option value="moderno">Moderno</option><option value="minimalista">Minimalista</option></select></label><label className="field"><span>Cursos e certificados</span><textarea rows="2" value={resume.courses} onChange={e=>set('courses',e.target.value)} placeholder="Cursos livres, oficinas, certificados..."/></label><label className="field"><span>Habilidades e pontos fortes</span><textarea rows="2" value={resume.skills} onChange={e=>set('skills',e.target.value)}/></label><label className="field"><span>Projetos pessoais ou voluntariado</span><textarea rows="2" value={resume.projects} onChange={e=>set('projects',e.target.value)} placeholder="Projetos escolares, atividades voluntárias..."/></label><label className="field"><span>Objetivo profissional</span><textarea rows="2" value={resume.objective} onChange={e=>set('objective',e.target.value)} placeholder="Busco uma oportunidade para aprender e contribuir..."/></label></div><div className="modal-footer"><button className="back-btn" onClick={onClose}>Fechar</button><button className="primary-btn" onClick={onGenerate}><Download size={16}/> Baixar currículo PDF</button></div></div></div>;
}

export default App;