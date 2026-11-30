-- StartJobs platform upgrade: verified employers, real applications, notifications and abuse controls.

create table if not exists company_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references startjobs_users(id) on delete cascade,
  company_name text not null check (char_length(trim(company_name)) between 2 and 120),
  contact_name text not null check (char_length(trim(contact_name)) between 2 and 100),
  contact_email text not null check (char_length(trim(contact_email)) between 5 and 254),
  website text not null default '',
  city text not null check (char_length(trim(city)) between 2 and 100),
  description text not null default '',
  status text not null default 'pending_verification' check (status in ('pending_verification','verified','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists company_profiles_status_idx on company_profiles(status);

create table if not exists company_jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references company_profiles(id) on delete cascade,
  payload jsonb not null,
  status text not null default 'draft' check (status in ('draft','pending_review','published','rejected','paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz
);
create index if not exists company_jobs_public_idx on company_jobs(status, created_at desc);
create index if not exists company_jobs_company_idx on company_jobs(company_id, created_at desc);

create table if not exists job_applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references company_jobs(id) on delete cascade,
  candidate_user_id uuid not null references startjobs_users(id) on delete cascade,
  status text not null default 'Enviada' check (status in ('Enviada','Em análise','Entrevista','Aprovada','Recusada')),
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(job_id, candidate_user_id)
);
create index if not exists job_applications_candidate_idx on job_applications(candidate_user_id, created_at desc);
create index if not exists job_applications_job_idx on job_applications(job_id, created_at desc);

create table if not exists user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references startjobs_users(id) on delete cascade,
  kind text not null,
  title text not null check (char_length(title) between 1 and 120),
  message text not null check (char_length(message) between 1 and 500),
  link text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists user_notifications_user_idx on user_notifications(user_id, created_at desc);

create table if not exists api_rate_limits (
  user_id uuid not null references startjobs_users(id) on delete cascade,
  route text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0,
  primary key(user_id, route)
);
