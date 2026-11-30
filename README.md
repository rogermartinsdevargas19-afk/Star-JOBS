# StartJobs

Plataforma web responsiva e instalável (PWA) para apoiar jovens e pessoas em busca da primeira oportunidade profissional.

## Tecnologias
- React 18 + Vite
- CSS responsivo
- localStorage para persistência local do perfil, candidaturas e progresso da Start Academy
- jsPDF para exportação do currículo em PDF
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

Não é necessário configurar variáveis de ambiente para o front-end demonstrativo atual. Não adicione tokens ou senhas ao repositório.

## Funcionalidades disponíveis
- Cadastro inicial em seis etapas, edição de perfil e opção de pular.
- Catálogo com 22 oportunidades demonstrativas em áreas como administração, atendimento, comércio, logística, marketing, produção, serviços e tecnologia; filtros por área, modalidade e tipo de contrato.
- Bloqueio de vagas incompatíveis com a idade informada; para menores de 18 anos, somente vagas classificadas como Jovem Aprendiz.
- Vagas salvas, persistidas no navegador.
- Candidaturas e linha do tempo armazenadas localmente.
- Start Academy com conteúdos e selo Candidato Preparado.
- Perfil e construtor de currículo com exportação em PDF.
- Exclusão dos dados locais.
- Aplicação instalável em navegadores compatíveis e shell offline básico.

## Limitações importantes antes de produção
Este repositório contém uma aplicação front-end funcional para demonstração, não uma plataforma de recrutamento em produção.

- As 22 oportunidades atuais são dados fictícios para demonstração. Não representam vagas abertas ou empresas contratantes reais.
- O botão de candidatura registra uma simulação local no navegador; nenhuma candidatura é enviada a empregadores.
- Perfil, candidaturas e progresso ficam no armazenamento local do dispositivo. Não existe conta, login, sincronização entre dispositivos, API ou banco de dados.
- O modo offline mantém o shell da aplicação disponível quando o navegador já armazenou os recursos; não fornece novas vagas nem sincroniza ações offline.
- Para operação real, será necessário integrar backend/API, autenticação segura, banco de dados, moderação e fontes verificadas de oportunidades, fluxo de candidatura, recuperação de conta, controles de acesso, monitoramento e revisão jurídica de privacidade e proteção de menores.

Não publique credenciais, dados pessoais reais ou chaves privadas no repositório. Não use os dados demonstrativos como se fossem oportunidades reais.
