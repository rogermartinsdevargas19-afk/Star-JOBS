# StartJobs

Plataforma web responsiva e instalável (PWA) para apoiar jovens e pessoas em busca da primeira oportunidade profissional.

## Tecnologias
- React 18 + Vite
- CSS responsivo
- localStorage para persistência local do perfil, candidaturas e progresso da Start Academy
- jsPDF para exportação do currículo em PDF
- Lucide React para ícones
- Web App Manifest + Service Worker para instalação e experiência offline básica

## Executar localmente
```bash
npm install
npm run dev
```

Gerar build de produção:
```bash
npm run build
npm run preview
```

Executar testes:
```bash
npm test
```

## Funcionalidades disponíveis
- Cadastro inicial em seis etapas, edição posterior e opção de pular.
- Filtros e recomendações de vagas demonstrativas.
- Bloqueio de vagas incompatíveis com a idade informada; para menores de 18 anos, somente vagas classificadas como Jovem Aprendiz.
- Candidaturas e linha do tempo armazenadas localmente.
- Start Academy com conteúdos e selo Candidato Preparado.
- Perfil e construtor de currículo com exportação em PDF.
- Exclusão dos dados locais.
- Aplicação instalável em navegadores compatíveis e shell offline básico.
- Metadados para compartilhamento e ícone da aplicação.

## Limitações importantes antes de produção
Este repositório contém uma aplicação front-end funcional para demonstração, não uma plataforma de recrutamento em produção.

- As seis oportunidades atuais são dados fictícios para demonstração. Não representam vagas abertas ou empresas contratantes reais.
- O botão de candidatura registra uma simulação local no navegador; nenhuma candidatura é enviada a empregadores.
- Perfil, candidaturas e progresso ficam no armazenamento local do dispositivo. Não existe conta, login, sincronização entre dispositivos, API ou banco de dados.
- O modo offline mantém o shell da aplicação disponível quando o navegador já armazenou os recursos; não fornece novas vagas nem sincroniza ações offline.
- Para operação real, será necessário integrar backend/API, autenticação segura, banco de dados, moderação e fontes verificadas de oportunidades, fluxo de candidatura, recuperação de conta, controles de acesso, monitoramento e revisão jurídica de privacidade e proteção de menores.

Não publique credenciais, dados pessoais reais ou chaves privadas no repositório. Não use os dados demonstrativos como se fossem oportunidades reais.
