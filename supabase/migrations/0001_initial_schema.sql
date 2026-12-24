create extension if not exists pgcrypto;
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.github_installations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  installation_id bigint not null,
  account_login text,
  created_at timestamptz not null default now(),
  unique(user_id, installation_id)
);
create table if not exists public.repositories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  github_repo_id bigint not null,
  installation_id bigint,
  full_name text not null,
  description text,
  default_branch text,
  language text,
  updated_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id, github_repo_id)
);
create table if not exists public.inspections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  repository_id uuid references public.repositories(id) on delete set null,
  repository_name text not null,
  status text not null default 'queued' check (status in ('queued','running','completed','failed')),
  overall_score integer check (overall_score between 0 and 100),
  summary jsonb not null default '{}'::jsonb,
  duration_ms integer,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create table if not exists public.inspection_findings (
  id uuid primary key default gen_random_uuid(),
  inspection_id uuid not null references public.inspections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  title text not null,
  severity text not null check (severity in ('critical','high','medium','low','info')),
  file_path text,
  start_line integer,
  end_line integer,
  explanation text not null,
  why_it_matters text,
  suggested_fix text,
  confidence numeric(4,3) check (confidence between 0 and 1),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.discord_integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  destination_label text,
  encrypted_webhook text,
  enabled boolean not null default false,
  event_preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  scheduled_at timestamptz not null,
  timezone text not null default 'UTC',
  status text not null default 'scheduled' check (status in ('scheduled','paused','sent','failed','cancelled')),
  created_at timestamptz not null default now()
);
create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reminder_id uuid references public.reminders(id) on delete set null,
  event_type text not null,
  status text not null,
  response_summary text,
  created_at timestamptz not null default now()
);
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists repositories_user_idx on public.repositories(user_id);
create index if not exists inspections_user_created_idx on public.inspections(user_id,created_at desc);
create index if not exists findings_inspection_idx on public.inspection_findings(inspection_id);
create index if not exists reminders_due_idx on public.reminders(scheduled_at) where status='scheduled';
create index if not exists notification_logs_user_idx on public.notification_logs(user_id,created_at desc);
alter table public.profiles enable row level security;
alter table public.github_installations enable row level security;
alter table public.repositories enable row level security;
alter table public.inspections enable row level security;
alter table public.inspection_findings enable row level security;
alter table public.discord_integrations enable row level security;
alter table public.reminders enable row level security;
alter table public.notification_logs enable row level security;
alter table public.user_settings enable row level security;
create policy "profile owner access" on public.profiles for all using (auth.uid()=id) with check (auth.uid()=id);
create policy "installation owner access" on public.github_installations for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "repository owner access" on public.repositories for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "inspection owner access" on public.inspections for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "finding owner access" on public.inspection_findings for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "discord owner access" on public.discord_integrations for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "reminder owner access" on public.reminders for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "notification owner access" on public.notification_logs for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "settings owner access" on public.user_settings for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
