# StartJobs

Plataforma web responsiva e instalável (PWA) para apoiar jovens e pessoas em busca da primeira oportunidade profissional.

## Tecnologias
- React 18 + Vite
- Supabase Auth, PostgreSQL com Row Level Security (RLS) e Realtime
- localStorage como cache/alternativa local para recursos ainda não sincronizados
- jsPDF para exportação do currículo em PDF
- Lucide React para ícones
- Web App Manifest + Service Worker para experiência instalável
- Netlify para hospedagem do front-end

## Executar localmente
Requisitos: Node.js 20 ou superior e npm.

```bash
npm install
npm run dev
```

Gerar build e executar testes:

```bash
npm run build
npm test
```

## Configuração do Supabase

O projeto utiliza o mesmo projeto Supabase para o banco PostgreSQL e o bate-papo em tempo real.

1. Crie ou abra seu projeto no [Supabase](https://supabase.com/).
2. Em **Authentication → Providers → Anonymous**, habilite o login anônimo. Ele é usado para identificar cada navegador e aplicar as políticas RLS. Para produção, configure CAPTCHA/anti-abuso.
3. Abra **SQL Editor** e execute todo o arquivo `supabase/schema.sql`. O script cria as tabelas e políticas de segurança, preservando a tabela do chat.
4. Em **Project Settings → API**, copie a Project URL e a chave pública **anon/publishable**.
5. Configure na raiz do projeto (arquivo `.env`, não versionado):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Reinicie o Vite. No Netlify, cadastre as mesmas variáveis em **Site configuration → Environment variables** e faça uma nova implantação.

**Nunca** coloque a chave `service_role` no navegador, em arquivos versionados ou no Netlify como variável `VITE_*`.

### Tabelas criadas

| Tabela | Finalidade | Acesso |
|---|---|---|
| `chat_messages` | Mensagens das salas públicas | Usuários autenticados podem ler; remetente só pode inserir com seu próprio ID |
| `candidate_profiles` | Estrutura para perfil do candidato | Somente o próprio usuário |
| `candidate_applications` | Candidaturas e histórico | Somente o próprio usuário |
| `employer_job_drafts` | Rascunhos de oportunidades criados na área Empresas | Somente o criador |
| `academy_progress` | Progresso dos conteúdos | Somente o próprio usuário |

Todas as tabelas pessoais usam Row Level Security (RLS). O banco não concede privilégios administrativos ou de empresa verificada a usuários anônimos.

### Área de empresas

A aba **Empresas** salva os rascunhos na tabela `employer_job_drafts` quando o Supabase está configurado. Cada sessão consegue consultar e excluir somente os próprios rascunhos. Sem conexão com o banco, a interface usa armazenamento local como alternativa.

Os rascunhos **não são publicados como vagas**. Para permitir publicação pública, será necessário criar autenticação empresarial, verificação de empresa, associação de usuários a empresas e políticas específicas no servidor. Não habilite publicação com login anônimo.

### Bate-papo em tempo real

O chat usa sessões anônimas, PostgreSQL com RLS e Supabase Realtime. As salas são públicas; não há mensagens privadas.

Salas disponíveis: Geral, Primeiro emprego, Administrativo, Atendimento e vendas, Tecnologia, Logística e produção.

- Histórico recente limitado a 60 mensagens por sala.
- Mensagens limitadas a 500 caracteres e apelidos a 24 caracteres.
- A presença mostra participantes conectados por sala.
- O perfil completo não é enviado ao chat.
- Antes de abrir ao público, implemente moderação, denúncia, rate limiting, CAPTCHA/anti-spam e política de retenção. Para menores de idade, mantenha salas públicas e não habilite contato privado entre desconhecidos.

## Funcionalidades disponíveis
- Cadastro inicial em seis etapas e edição de perfil.
- Catálogo com 23 oportunidades demonstrativas; não são vagas reais verificadas.
- Filtros por área, cidade/região, modalidade e salário mínimo.
- Vagas salvas no navegador.
- Candidaturas e histórico ainda mantidos localmente nesta versão.
- Start Academy com conteúdos e selo Candidato Preparado.
- Construtor de currículo com exportação PDF em três modelos.
- Área Empresas com rascunhos persistidos no Supabase.
- Chat público em tempo real, quando configurado.
- Exclusão dos dados locais.

## Privacidade, identidade e limitações

O login anônimo cria uma identidade vinculada à sessão do navegador. Isso não equivale a uma conta recuperável: limpar os dados do navegador ou trocar de dispositivo pode fazer o usuário perder o acesso àquela identidade e aos rascunhos associados. Para sincronização entre dispositivos, será necessário implementar cadastro e recuperação de conta.

O esquema já prepara tabelas protegidas para perfis, candidaturas e progresso, mas a interface de candidato ainda mantém esses dados no navegador nesta etapa. Não considere os dados demonstrativos como oportunidades abertas, nem as mudanças locais de status como atualizações enviadas por recrutadores.

Antes de produção, ainda são necessários: autenticação recuperável, integração completa do fluxo de candidato, cadastro empresarial verificado, publicação e revisão de vagas, recebimento seguro de currículos, moderação, monitoramento, política de retenção e revisão jurídica de privacidade e proteção de menores.

## Publicar no Netlify

A configuração está em `netlify.toml`:
- Build command: `npm run build`
- Publish directory: `dist`
- Node.js: 20

Conecte o repositório GitHub e configure a branch de produção conforme o fluxo de release do projeto. As variáveis do Supabase devem estar cadastradas no ambiente de produção. Alterações de banco devem ser aplicadas pelo SQL Editor do Supabase antes de liberar recursos dependentes delas.
