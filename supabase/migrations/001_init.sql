-- GitHub Project Inspector — initial schema
-- Run in the Supabase SQL editor or with `supabase db push`.
-- RLS is enabled on every table; users only see their own rows.

create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  avatar_url text,
  github_username text,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.github_installations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  installation_id bigint not null,
  account_login text not null,
  account_type text not null default 'User',
  repository_selection text not null default 'all',
  status text not null default 'connected' check (status in ('connected','disconnected')),
  encrypted_access_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, installation_id)
);

create table public.repositories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  installation_id bigint,
  github_id bigint not null,
  full_name text not null,
  name text not null,
  owner text not null,
  private boolean not null default false,
  default_branch text not null default 'main',
  description text,
  html_url text not null default '',
  language text,
  stargazers_count integer not null default 0,
  forks_count integer not null default 0,
  pushed_at timestamptz,
  updated_at timestamptz not null default now(),
  last_synced_at timestamptz not null default now(),
  unique (user_id, github_id)
);

create table public.inspections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  repository_id uuid references public.repositories(id) on delete set null,
  repo_full_name text not null,
  branch text not null default '',
  status text not null default 'queued' check (status in ('queued','running','completed','failed')),
  health_score integer check (health_score between 0 and 100),
  files_analyzed integer not null default 0,
  files_considered integer not null default 0,
  duration_ms integer,
  model text,
  error text,
  summary jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.inspection_findings (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references public.inspections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  severity text not null check (severity in ('critical','high','medium','low')),
  title text not null,
  file_path text,
  line_start integer,
  line_end integer,
  explanation text not null default '',
  why_it_matters text not null default '',
  suggested_solution text not null default '',
  confidence integer not null default 50 check (confidence between 0 and 100),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.inspection_reports (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null unique references public.inspections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  repo_full_name text not null,
  health_score integer not null default 0,
  generated_at timestamptz not null default now()
);

create table public.discord_integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  encrypted_webhook_url text,
  webhook_masked text,
  enabled boolean not null default false,
  notify_inspection_completed boolean not null default true,
  notify_critical boolean not null default true,
  notify_inspection_failed boolean not null default true,
  notify_reminders boolean not null default true,
  notify_weekly_summary boolean not null default false,
  custom_message text not null default '',
  test_status text not null default 'never',
  last_test_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  scheduled_at timestamptz not null,
  timezone text not null default 'UTC',
  frequency text not null default 'once' check (frequency in ('once','daily','weekly','monthly')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  next_run_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  channel text not null default 'discord-webhook',
  status text not null check (status in ('sent','failed')),
  message_preview text not null default '',
  error text,
  created_at timestamptz not null default now()
);

create table public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  groq_model text not null default 'openai/gpt-oss-120b',
  max_context_chars integer not null default 110000,
  max_files integer not null default 60,
  min_confidence integer not null default 40,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for the hot query paths
create index inspections_user_created_idx on public.inspections (user_id, created_at desc);
create index inspection_findings_inspection_idx on public.inspection_findings (inspection_id);
create index inspection_findings_user_idx on public.inspection_findings (user_id);
create index repositories_user_pushed_idx on public.repositories (user_id, pushed_at desc);
create index reminders_next_run_idx on public.reminders (status, next_run_at);
create index notification_logs_user_created_idx on public.notification_logs (user_id, created_at desc);

-- Row Level Security: owner-only access on every table.
alter table public.profiles enable row level security;
alter table public.github_installations enable row level security;
alter table public.repositories enable row level security;
alter table public.inspections enable row level security;
alter table public.inspection_findings enable row level security;
alter table public.inspection_reports enable row level security;
alter table public.discord_integrations enable row level security;
alter table public.reminders enable row level security;
alter table public.notification_logs enable row level security;
alter table public.user_settings enable row level security;

do $$
declare t text;
begin
  foreach t in array array['profiles','github_installations','repositories','inspections','inspection_findings','inspection_reports','discord_integrations','reminders','notification_logs','user_settings']
  loop
    execute format('create policy %I_owner_all on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', t, t);
  end loop;
end $$;

-- Service-role-only cron access is implicit: the anon/user policies above
-- do not grant access, and the service key bypasses RLS by design.
-- Auto-create a profile on signup.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email) values (new.id, new.email)
  on conflict (user_id) do nothing;
  insert into public.user_settings (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
