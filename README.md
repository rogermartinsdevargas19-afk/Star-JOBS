# StartJobs

Plataforma web responsiva e instalável (PWA) para apoiar jovens e pessoas em busca da primeira oportunidade profissional.

## Tecnologias
- React 18 + Vite
- CSS responsivo
- localStorage para persistência local do perfil, candidaturas e progresso da Start Academy
- jsPDF para exportação do currículo em PDF
- Supabase Auth anônimo, Postgres com RLS e Supabase Realtime para o bate-papo público
- Lucide React para ícones
- Web App Manifest + Service Worker para instalação e experiência offline básica
- Netlify para build e hospedagem do front-end

## Executar localmente
Requisitos: Node.js 20 ou superior e npm.

```bash
npm install
npm run dev
```

Gerar e testar o build de produção:

```bash
npm run build
npm run preview
```

Executar testes:

```bash
npm test
```

## Publicar no Netlify

A configuração já está no arquivo `netlify.toml`:

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Node.js:** 20
- Redirecionamento de SPA para `index.html`, para evitar 404 em acessos diretos.
- Cabeçalhos de segurança e políticas de cache para assets e Service Worker.

Passos para publicar:

1. Entre no Netlify e escolha **Add new site → Import an existing project**.
2. Conecte o GitHub e selecione `rogermartinsdevargas19-afk/Star-JOBS`.
3. Selecione a branch `feat/startjobs-app` para publicar a versão que contém estas alterações (ou use `main` depois que o PR for revisado e mesclado).
4. Confirme os comandos detectados: `npm run build` e diretório `dist`.
5. Clique em **Deploy**. O Netlify instalará as dependências e executará o build.

Para ativar o bate-papo, configure as variáveis de ambiente descritas na seção **Bate-papo em tempo real** abaixo. Nunca adicione chaves privadas ou service-role ao repositório.

## Funcionalidades disponíveis
- Cadastro inicial em seis etapas, edição de perfil e opção de pular.
- Catálogo com 23 oportunidades demonstrativas em áreas como administração, atendimento, comércio, logística, marketing, produção, serviços e tecnologia; filtros por área, modalidade e tipo de contrato.
- Aba Bate-papo com salas públicas por assunto, histórico recente e mensagens em tempo real (requer configuração do Supabase).
- Bloqueio de vagas incompatíveis com a idade informada; para menores de 18 anos, somente vagas classificadas como Jovem Aprendiz.
- Vagas salvas, persistidas no navegador.
- Candidaturas e linha do tempo armazenadas localmente.
- Start Academy com conteúdos e selo Candidato Preparado.
- Perfil e construtor de currículo com exportação em PDF.
- Exclusão dos dados locais.
- Aplicação instalável em navegadores compatíveis e shell offline básico.


## Bate-papo em tempo real (Supabase)

O chat usa Supabase Auth com sessões anônimas, PostgreSQL com Row Level Security (RLS) e Supabase Realtime. As salas são públicas; não há mensagens privadas.

### Configuração necessária

1. Crie um projeto no [Supabase](https://supabase.com/).
2. No painel do Supabase, abra **Authentication → Providers → Anonymous** e habilite o login anônimo. Para produção, configure proteção contra abuso/CAPTCHA.
3. Abra **SQL Editor**, execute todo o conteúdo de `supabase/schema.sql`.
4. Em **Project Settings → API**, copie a Project URL e a chave pública **anon/publishable**. Nunca use a chave `service_role` no navegador.
5. Na raiz do projeto, copie `.env.example` para `.env` e preencha:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Reinicie o Vite com `npm run dev`.
7. No Netlify, adicione as mesmas duas variáveis em **Site configuration → Environment variables** e publique novamente.

O componente cria uma sessão anônima para cada navegador, carrega as últimas 60 mensagens da sala, mostra a quantidade de participantes online via Presence e recebe novas mensagens via Realtime. A presença é exibida por sala e pode variar conforme a conexão dos navegadores. Os usuários escolhem um apelido; o perfil completo não é enviado ao chat.

### Salas disponíveis
- Geral
- Primeiro emprego
- Administrativo
- Atendimento e vendas
- Tecnologia
- Logística e produção

### Segurança e limites
- RLS exige sessão autenticada e impede enviar mensagens em nome de outro ID de usuário.
- Mensagens limitadas a 500 caracteres e apelidos a 24 caracteres.
- As salas são públicas e o histórico é visível aos participantes autenticados.
- Não existe chat privado, upload de arquivos, bloqueio de usuários ou painel de moderação nesta versão.
- Antes de abrir para o público, implemente moderação, denúncia, rate limiting no servidor, CAPTCHA/anti-spam, política de retenção e fluxo de suporte. Não trate o chat como canal para compartilhar dados pessoais.
- Para usuários menores de idade, mantenha as salas públicas e supervisione a comunidade; não habilite contato privado entre desconhecidos.

Sem as variáveis do Supabase e a execução do SQL, a aba mostra a interface e instruções, mas não conecta pessoas em tempo real.

## Limitações importantes antes de produção
Este repositório contém uma aplicação front-end funcional para demonstração, não uma plataforma de recrutamento em produção.

- As 23 oportunidades atuais são dados fictícios para demonstração. Não representam vagas abertas ou empresas contratantes reais.
- O botão de candidatura registra uma simulação local no navegador; nenhuma candidatura é enviada a empregadores.
- Perfil, candidaturas e progresso ficam no armazenamento local do dispositivo. O perfil, candidaturas e progresso da plataforma continuam locais; o bate-papo é a única funcionalidade que usa Supabase quando configurado.
- O modo offline mantém o shell da aplicação disponível quando o navegador já armazenou os recursos; não fornece novas vagas nem sincroniza ações offline.
- Para operação real, será necessário integrar backend/API, autenticação segura, banco de dados, moderação e fontes verificadas de oportunidades, fluxo de candidatura, recuperação de conta, controles de acesso, monitoramento e revisão jurídica de privacidade e proteção de menores.

Não publique credenciais, dados pessoais reais ou chaves privadas no repositório. Não use os dados demonstrativos como se fossem oportunidades reais.


## Recursos adicionados nesta evolução (modo demonstração)

- **Painel de candidaturas:** permite atualizar localmente a etapa de cada candidatura e registra o histórico de alterações no navegador. Não representa movimentações enviadas por uma empresa.
- **Busca avançada:** acrescenta filtros por cidade/região e modalidade, mantendo a ordenação por compatibilidade do perfil.
- **Currículo:** oferece três estilos de PDF (clássico, moderno e minimalista), além dos campos para cursos, habilidades, objetivo e projetos.
- **Área de empresas:** permite montar e excluir rascunhos de oportunidades no navegador. Não publica anúncios, não cria contas empresariais e não recebe candidaturas.
- **Privacidade:** mensagens privadas e contato direto entre desconhecidos não foram habilitados nesta etapa, especialmente porque a plataforma atende pessoas menores de idade. O chat segue público e com avisos de segurança.

### O que ainda exige backend e validação antes de produção

Contas verificadas de empresas, publicação pública de vagas, recebimento de currículos, sincronização de candidaturas entre dispositivos, notificações reais, mensagens privadas seguras, moderação/denúncia/bloqueio e painel administrativo protegido por permissões de servidor. Não conceda funções administrativas pelo front-end nem trate rascunhos demonstrativos como vagas publicadas.
