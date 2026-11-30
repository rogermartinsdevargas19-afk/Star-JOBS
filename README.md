# StartJobs

Plataforma web responsiva e instalável (PWA) para apoiar jovens e pessoas em busca da primeira oportunidade profissional.

## Tecnologias
- React 18 + Vite
- Netlify Database (PostgreSQL) para dados persistentes
- Netlify Functions para API privada do banco
- Sessão anônima com cookie HttpOnly, assinatura HMAC e isolamento por usuário
- localStorage como cache e alternativa temporária
- jsPDF para exportação de currículo em PDF
- Lucide React, Web App Manifest e Service Worker

## Banco de dados Netlify

O projeto usa **Netlify Database**, PostgreSQL gerenciado pela própria Netlify. O navegador nunca recebe a URL nem as credenciais do banco: todas as consultas passam por netlify/functions/api.mjs.

A estrutura é criada pela migration netlify/database/migrations/0001_startjobs_core.sql. Como @netlify/database está nas dependências, o Netlify pode provisionar o banco e aplicar as migrations durante o deploy. Também é possível criar manualmente em **Netlify → seu site → Data & Storage → Database → Create database**.

### Dados cobertos

| Área do site | Persistência |
|---|---|
| Perfil e cadastro inicial | Perfil do candidato em candidate_workspaces |
| Catálogo de oportunidades | job_catalog, com as oportunidades demonstrativas do projeto |
| Vagas salvas | candidate_workspaces.saved_jobs |
| Candidaturas e histórico | candidate_workspaces.applications |
| Start Academy | candidate_workspaces.academy_progress |
| Dados do construtor de currículo | candidate_workspaces.resumes |
| Rascunhos de empresas | employer_job_drafts, isolados por sessão |
| Chat público | chat_messages, histórico de até 60 mensagens por sala |
| Participantes online | chat_presence, com expiração por inatividade |

O catálogo atual contém oportunidades demonstrativas, não vagas reais verificadas. A área de empresas salva rascunhos privados; não publica vagas no catálogo. As candidaturas e seus status continuam sendo registros do candidato, não atualizações enviadas por recrutadores.

### Segurança e identidade

- A API cria uma identidade anônima por navegador e a mantém em cookie HttpOnly, Secure em produção e SameSite=Lax.
- O identificador é assinado no servidor com HMAC. O navegador não pode escolher o ID de outro usuário nas rotas da API.
- Dados de perfil, favoritos, candidaturas, progresso e currículo são separados por usuário.
- Rascunhos de empresa, mensagens e presença são associados à sessão que os criou.
- Não há mensagens privadas nem privilégios administrativos ou empresariais.
- A identidade anônima não é uma conta recuperável: limpar cookies ou trocar de navegador pode perder o acesso aos dados. Cadastro com e-mail e recuperação de conta ainda precisam ser implementados.
- Antes de uso público, adicione moderação, denúncia, rate limiting, CAPTCHA/anti-spam, retenção e monitoramento. Mantenha o chat público e sem contato privado entre desconhecidos.

### Configuração no painel Netlify

1. Abra o site no Netlify.
2. Entre em **Data & Storage → Database** e crie o banco PostgreSQL, se ainda não existir.
3. Em **Project configuration → Environment variables**, crie STARTJOBS_SESSION_SECRET com um valor aleatório forte de pelo menos 32 caracteres. Gere localmente, por exemplo com openssl rand -hex 32. Não coloque o valor em VITE_*, no GitHub ou no código.
4. Garanta que a variável esteja disponível para Functions nos contextos que você utilizar.
5. Faça um Deploy Preview da branch de desenvolvimento para validar. O Netlify Database cria uma branch isolada do banco para previews; produção só usa o banco principal.
6. Após validar, o deploy de produção aplica as migrations no ciclo do Netlify.

**Importante:** o Netlify Database está disponível em planos baseados em créditos e o uso de computação/tráfego consome créditos. Confira os limites e o consumo no painel antes de ativar em produção.

### Desenvolvimento local

Requisitos: Node.js 20.12.2 ou superior e npm.

\`\`\`bash
npm install
npx netlify dev
\`\`\`

O comando netlify dev integra as Functions e o ambiente local de desenvolvimento do Netlify Database. O Vite isolado (npm run dev) não executa a API de banco.

Build e testes:

\`\`\`bash
npm run build
npm test
\`\`\`

## Funcionalidades disponíveis
- Cadastro inicial em seis etapas e edição de perfil.
- Catálogo com 23 oportunidades demonstrativas.
- Busca e filtros por área, cidade/região, modalidade e salário mínimo.
- Favoritos, candidaturas e histórico de etapas.
- Start Academy, progresso e selo Candidato Preparado.
- Construtor de currículo e exportação PDF em três modelos.
- Área Empresas com criação, listagem e exclusão de rascunhos privados.
- Chat público em seis salas, com atualização periódica, histórico e presença aproximada.
- Exclusão dos dados associados à sessão e dos dados locais.

## Limitações atuais
- O status de candidatura é alterado pelo próprio candidato na interface de demonstração; não representa uma decisão real de recrutador.
- As vagas existentes são demonstrativas; não foram verificadas com empresas.
- Rascunhos não são publicados. Publicação exige contas empresariais verificadas, revisão e regras próprias.
- O chat atualiza mensagens por consulta periódica (aproximadamente a cada 3 segundos), não por WebSocket.
- O login é anônimo por navegador, sem recuperação de conta.
- Arquivos PDF são gerados no dispositivo; o conteúdo do formulário do currículo é sincronizado, mas o arquivo PDF não é enviado ao servidor.
- Dados antigos que estavam no Supabase ou apenas no navegador não são migrados automaticamente para o Netlify Database.

## Netlify
A configuração de build está em netlify.toml:
- Build command: npm run build
- Publish directory: dist
- Functions: netlify/functions
- API: /api/*

A branch main continua sendo a branch de produção. O trabalho de banco deve ser validado em preview antes de qualquer integração ou publicação de produção.
