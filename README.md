# StartJobs

Plataforma web responsiva para apoiar pessoas que procuram a primeira oportunidade profissional, com vagas, perfil, currículo, aprendizagem, candidaturas e área de empresas.

## Tecnologias
- React 18 + Vite
- Netlify Database (PostgreSQL)
- Netlify Functions para a API privada
- Sessão anônima por navegador, cookie HttpOnly e assinatura HMAC
- jsPDF para exportação de currículo
- Lucide React, Web App Manifest e Service Worker

## Banco de dados Netlify

O navegador não recebe credenciais do PostgreSQL. As operações passam por netlify/functions/api.mjs.

As migrations são executadas em ordem:
- netlify/database/migrations/0001_startjobs_core.sql — usuários, perfil, catálogo, rascunhos e chat.
- netlify/database/migrations/0002_recruitment_notifications_security.sql — empresas, vagas submetidas à revisão, candidaturas reais, notificações e limites de requisição.

### Dados persistidos

| Funcionalidade | Persistência |
|---|---|
| Perfil e consentimento | candidate_workspaces.profile |
| Favoritos | candidate_workspaces.saved_jobs |
| Histórico de demonstração | candidate_workspaces.applications |
| Cursos concluídos | candidate_workspaces.academy_progress |
| Currículo | candidate_workspaces.resumes |
| Catálogo demonstrativo | job_catalog |
| Cadastro empresarial | company_profiles |
| Vagas enviadas por empresas | company_jobs |
| Candidaturas a vagas aprovadas | job_applications |
| Central de notificações | user_notifications |
| Chat e presença | chat_messages e chat_presence |
| Proteção contra excesso de requisições | api_rate_limits |

### Vagas e verificação

As 23 oportunidades que acompanham o projeto são **demonstrativas**. Elas não são anúncios reais confirmados e não recebem candidaturas.

Empresas podem enviar cadastro e rascunhos de vagas. O cadastro começa como pending_verification. Uma vaga enviada por empresa ainda não verificada fica como draft; depois da verificação, novas vagas ficam como pending_review. Somente vagas com status published, pertencentes a empresa com status verified, aparecem como oportunidades candidáveis.

**Não existe aprovação automática nem painel administrativo público.** A verificação deve ser feita por um responsável autorizado, depois de conferir a existência da empresa e a legitimidade da oportunidade. No momento, essa aprovação é operacional, pelo console protegido do banco:

\`\`\`sql
-- 1. Após validar a empresa por canais independentes:
UPDATE company_profiles
SET status = 'verified', updated_at = now()
WHERE id = '<COMPANY_UUID>' AND status = 'pending_verification';

-- 2. Envie rascunhos para revisão:
UPDATE company_jobs
SET status = 'pending_review', updated_at = now()
WHERE company_id = '<COMPANY_UUID>'::uuid AND status = 'draft';

-- 3. Somente depois de revisar os dados da vaga:
UPDATE company_jobs
SET status = 'published',
    expires_at = now() + interval '30 days',
    updated_at = now()
WHERE id = '<JOB_UUID>'::uuid
  AND company_id = '<COMPANY_UUID>'::uuid
  AND status = 'pending_review';
\`\`\`

Não execute esses comandos sem verificar a empresa e a vaga. Não dê acesso ao console do banco a recrutadores ou usuários comuns.

### Candidaturas e notificações

- O candidato só consegue se candidatar a vagas publicadas de empresas verificadas.
- A API verifica perfil, consentimento, data de nascimento declarada e contrato no servidor; não confia apenas nos filtros do navegador. A data informada não equivale à verificação documental da idade.
- Para candidatos menores de 18 anos, o fluxo aceita apenas oportunidades de Jovem Aprendiz.
- Cada candidato pode se candidatar uma vez à mesma vaga e cancelar a candidatura enquanto estiver em Enviada ou Em análise.
- A empresa verificada pode visualizar candidatos apenas das suas vagas, atualizar etapas e pausar oportunidades publicadas. Rascunhos e vagas ainda não publicadas podem ser excluídos.
- Mudanças de status geram notificações para o candidato; novas candidaturas notificam a empresa.
- A central permite marcar notificações individualmente ou todas como lidas.

### Segurança, privacidade e limites

- Cookie de sessão HttpOnly, SameSite=Lax, Secure em produção e assinatura HMAC.
- Verificação de origem em requisições que alteram dados.
- Limites de requisição para candidaturas, mensagens, criação de vagas e atualizações.
- Validação de campos, tamanho de requisições e autorização por proprietário no servidor.
- Dados de candidatos não são expostos no catálogo público; o perfil é compartilhado com a empresa responsável somente após candidatura.
- Exclusão remove perfil, candidaturas, notificações, cadastro empresarial, rascunhos e dados do chat associados à sessão.
- A sessão atual é anônima e vinculada ao navegador. Não existe recuperação de conta, login por e-mail ou sincronização entre dispositivos. Perder cookies pode significar perder acesso aos dados.
- Antes de abrir cadastro empresarial e candidaturas ao público, implemente autenticação recuperável e um processo de verificação administrativa com trilha de auditoria.
- O chat é público, não possui mensagens privadas e ainda precisa de moderação humana, denúncia, bloqueio e controles anti-spam adicionais.

**LGPD:** disponibilize aviso de privacidade completo, finalidade, base legal, retenção, contato do controlador e canal para solicitações dos titulares antes do uso público. O consentimento do formulário não substitui a revisão jurídica e operacional do tratamento de dados.

## Configuração no Netlify

1. Abra o projeto no Netlify e crie o PostgreSQL em **Data & Storage → Database → Create database**.
2. Em **Project configuration → Environment variables**, configure STARTJOBS_SESSION_SECRET como variável server-side com pelo menos 32 caracteres aleatórios. Gere localmente, por exemplo: openssl rand -hex 32.
3. Não use prefixo VITE_ para o segredo. Nunca o publique no GitHub.
4. Use um Deploy Preview para validar migrations e funções antes de qualquer integração de produção.
5. Confirme no painel que as migrations 0001 e 0002 foram aplicadas.

Netlify Database consome créditos de acordo com o plano e uso. Confira limites e consumo no painel.

## Desenvolvimento local

Requisitos: Node.js 20.12.2 ou superior e npm.

\`\`\`bash
npm install
npx netlify dev
\`\`\`

O Vite isolado não executa as Netlify Functions nem a API do banco.

\`\`\`bash
npm test
npm run build
node --check netlify/functions/api.mjs
\`\`\`

## Funcionalidades da aplicação
- Cadastro e edição de perfil em etapas.
- Catálogo com oportunidades demonstrativas e oportunidades de empresas aprovadas.
- Busca e filtros por área, cidade, modalidade, contrato e remuneração.
- Favoritos e recomendações conforme perfil.
- Candidaturas reais somente para vagas verificadas e aprovadas.
- Acompanhamento de etapas e notificações.
- Área empresarial com cadastro, envio de vagas para revisão e gestão de candidaturas após verificação.
- Construtor de currículo com objetivo, experiência, cursos, habilidades, projetos, portfólio e idiomas; exportação em PDF em três modelos.
- Start Academy com progresso.
- Chat público em seis salas, com atualização periódica e presença aproximada.
- Exclusão dos dados associados à sessão.

## Limitações conhecidas
- Não há integração automática com portais externos de emprego; o catálogo de empresas depende de cadastro e revisão manual.
- As vagas demonstrativas não são oportunidades reais.
- Não há painel administrativo para aprovar empresas e vagas; a aprovação é feita por operador autorizado no banco.
- A identidade de usuário é anônima, sem recuperação de conta. Autenticação permanente deve ser implementada antes de operação pública.
- O chat usa polling de aproximadamente 3 segundos, não WebSocket.
- O PDF é gerado no dispositivo; os campos do currículo são persistidos, mas o arquivo não é enviado ao servidor.
- Dados antigos do Supabase ou apenas do navegador não são migrados automaticamente.

## Netlify
A configuração está em netlify.toml:
- Build: npm run build
- Publish: dist
- Functions: netlify/functions
- API: /api/*

A branch main continua sendo a branch de produção. Não faça merge nem deploy de produção sem autorização explícita.
