-- StartJobs: estrutura persistente para todas as áreas disponíveis.
-- Aplicada automaticamente pelo Netlify Database durante o deploy.

create extension if not exists pgcrypto;

create table if not exists startjobs_users (
  id uuid primary key,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists candidate_workspaces (
  user_id uuid primary key references startjobs_users(id) on delete cascade,
  profile jsonb not null default '{}'::jsonb,
  saved_jobs jsonb not null default '[]'::jsonb,
  applications jsonb not null default '[]'::jsonb,
  academy_progress jsonb not null default '[]'::jsonb,
  resumes jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists job_catalog (
  id text primary key,
  payload jsonb not null,
  source text not null default 'demo' check (source in ('demo','company')),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists job_catalog_published_idx on job_catalog (published, updated_at desc);

create table if not exists employer_job_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references startjobs_users(id) on delete cascade,
  company text not null check (char_length(trim(company)) between 1 and 80),
  title text not null check (char_length(trim(title)) between 1 and 100),
  city text not null check (char_length(trim(city)) between 1 and 80),
  mode text not null check (mode in ('Presencial','Híbrido','Remoto')),
  contract text not null check (contract in ('Jovem Aprendiz','Estágio','CLT','Temporário')),
  description text not null check (char_length(trim(description)) between 1 and 1200),
  status text not null default 'Rascunho' check (status = 'Rascunho'),
  created_at timestamptz not null default now()
);
create index if not exists employer_job_drafts_owner_idx on employer_job_drafts (user_id, created_at desc);

create table if not exists chat_messages (
  id bigint generated always as identity primary key,
  room text not null check (room in ('geral','primeiro-emprego','administrativo','atendimento','tecnologia','logistica')),
  user_id uuid not null references startjobs_users(id) on delete cascade,
  display_name varchar(24) not null check (char_length(trim(display_name)) between 1 and 24),
  content varchar(500) not null check (char_length(trim(content)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_room_created_idx on chat_messages (room, created_at desc);

create table if not exists chat_presence (
  room text not null check (room in ('geral','primeiro-emprego','administrativo','atendimento','tecnologia','logistica')),
  user_id uuid not null references startjobs_users(id) on delete cascade,
  display_name varchar(24) not null,
  last_seen_at timestamptz not null default now(),
  primary key (room, user_id)
);
create index if not exists chat_presence_seen_idx on chat_presence (room, last_seen_at desc);

-- Não existe tabela de mensagens privadas. A comunidade é pública por desenho.
