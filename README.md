# StartJobs

Plataforma responsiva para apoiar jovens e pessoas em busca da primeira oportunidade profissional.

## Tecnologias
- React 18 + Vite
- CSS responsivo com suporte a preferência por movimento reduzido
- localStorage para persistência local do perfil, candidaturas e progresso da Start Academy
- jsPDF para exportação do currículo em PDF
- Lucide React para ícones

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

## Funcionalidades
- Cadastro inicial em seis etapas, edição posterior e opção de pular.
- Filtros e recomendações de vagas demonstrativas.
- Bloqueio de vagas incompatíveis com a idade informada; para menores de 18 anos, somente vagas classificadas como Jovem Aprendiz.
- Candidaturas e linha do tempo local.
- Start Academy com selo Candidato Preparado.
- Perfil e construtor de currículo com exportação em PDF.
- Exclusão dos dados locais.

## Aviso importante
As seis oportunidades são dados fictícios para demonstração e não representam vagas abertas ou empresas contratantes reais. O protótipo não envia candidaturas a empregadores nem transmite dados pessoais para um servidor. Para operação real, será necessário integrar uma API/backend, autenticação segura, gestão de consentimento e privacidade, validação jurídica das vagas e fontes verificadas de oportunidades.

O cadastro salva dados pessoais no armazenamento local do navegador apenas após consentimento. O usuário pode excluir os dados pela área Perfil. Não armazene credenciais ou dados sensíveis neste protótipo.