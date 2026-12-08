-- 007: one row per email we send (or fail to send), so the admin dashboard can show sends, failures and opens.
-- Safe to run more than once. No policies on purpose: only the service role (server) can read or write it.
create table if not exists public.email_log (
  id uuid primary key,
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('digest', 'quiet', 'setup', 'first')),
  status text not null check (status in ('sent', 'failed')),
  error text,
  jobs_count int,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  open_count int not null default 0
);
create index if not exists email_log_created on public.email_log (created_at desc);
alter table public.email_log enable row level security;

grant all on public.email_log to service_role;
