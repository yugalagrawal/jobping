-- JobPing database schema. Run once in Supabase: SQL Editor -> New query -> paste -> Run.

create extension if not exists "pgcrypto";

-- Profiles (one per auth user) ------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  phone text,
  job_title text,                                  -- current or most recent job title
  notice_period text,                              -- immediate|15|30|60|90
  search_urgency text,                             -- active|open|exploring
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

-- Job search preferences -------------------------------------------------------
create table if not exists public.preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  titles text[] not null default '{}',            -- e.g. {'product manager','senior pm'}
  exclude_keywords text[] not null default '{}',  -- e.g. {'intern','analyst'}
  locations text[] not null default '{}',         -- e.g. {'bangalore','india'}
  work_modes text[] not null default '{remote,hybrid,onsite}',
  experience_years int,                           -- years of full-time work experience
  levels text[] not null default '{}',            -- derived from experience_years (empty = any)
  min_salary numeric,
  salary_currency text not null default 'INR',
  salary_period text not null default 'year',
  company_types text[] not null default '{}',     -- startup|scaleup|mnc|enterprise (empty = any)
  company_sizes text[] not null default '{}',     -- <100|100-500|500-5k|5k+ (empty = any)
  sources text[] not null default '{career_pages,remotive,remoteok,weworkremotely,himalayas}',
  active boolean not null default true,
  last_search_at timestamptz,
  updated_at timestamptz not null default now()
);

-- For databases created before experience_years existed:
alter table public.preferences add column if not exists experience_years int;
alter table public.preferences add column if not exists company_types text[] not null default '{}';
alter table public.preferences add column if not exists company_sizes text[] not null default '{}';
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists job_title text;
alter table public.profiles add column if not exists notice_period text;
alter table public.profiles add column if not exists search_urgency text;
alter table public.profiles add column if not exists onboarded boolean not null default false;

-- Telegram connection ----------------------------------------------------------
create table if not exists public.telegram_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chat_id bigint not null unique,
  username text,
  linked_at timestamptz not null default now()
);

create table if not exists public.telegram_link_tokens (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);

-- Jobs that matched at least one user (cache) ----------------------------------
create table if not exists public.jobs (
  id text primary key,
  source text not null,
  company text not null,
  title text not null,
  location text,
  url text not null,
  remote boolean not null default false,
  posted_at timestamptz,
  first_seen timestamptz not null default now()
);

-- Which job was shown to which user --------------------------------------------
create table if not exists public.matches (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null references public.jobs(id) on delete cascade,
  status text not null default 'new' check (status in ('new', 'saved', 'dismissed', 'applied')),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);
create index if not exists matches_user_created on public.matches (user_id, created_at desc);

-- Premium waitlist -------------------------------------------------------------
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  interest text,
  created_at timestamptz not null default now(),
  unique (email)
);

-- Row level security -----------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.preferences enable row level security;
alter table public.telegram_links enable row level security;
alter table public.telegram_link_tokens enable row level security;
alter table public.jobs enable row level security;
alter table public.matches enable row level security;
alter table public.waitlist enable row level security;

drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (auth.uid() = id)
  with check (auth.uid() = id and plan = (select plan from public.profiles where id = auth.uid()));

drop policy if exists "own prefs all" on public.preferences;
create policy "own prefs all" on public.preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own telegram read" on public.telegram_links;
create policy "own telegram read" on public.telegram_links for select using (auth.uid() = user_id);
drop policy if exists "own telegram delete" on public.telegram_links;
create policy "own telegram delete" on public.telegram_links for delete using (auth.uid() = user_id);

-- link tokens and waitlist: server (service role) only, no policies = no client access

drop policy if exists "jobs readable if matched" on public.jobs;
create policy "jobs readable if matched" on public.jobs for select using (
  exists (select 1 from public.matches m where m.job_id = jobs.id and m.user_id = auth.uid())
);

drop policy if exists "own matches read" on public.matches;
create policy "own matches read" on public.matches for select using (auth.uid() = user_id);
drop policy if exists "own matches update" on public.matches;
create policy "own matches update" on public.matches for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-create profile + empty preferences on signup ----------------------------
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  insert into public.preferences (user_id) values (new.id);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Table permissions ------------------------------------------------------------
-- New Supabase projects do not auto-grant API access to new tables, so grant explicitly.
-- Row-level security above still limits which rows each user can touch.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.profiles, public.preferences, public.telegram_links, public.jobs, public.matches to authenticated;
grant all on all tables in schema public to service_role;
-- Server-only tables: no access for browser users.
revoke all on public.telegram_link_tokens, public.waitlist from anon, authenticated;
-- Daily email digest: per-user delivery time, on/off switch, and the user's email on the profile.
-- Safe to run more than once.

alter table public.profiles add column if not exists email text;
alter table public.preferences add column if not exists delivery_hour int not null default 8;   -- hour of day, India time (IST)
alter table public.preferences add column if not exists email_digest boolean not null default true;
alter table public.preferences drop constraint if exists preferences_delivery_hour_check;
alter table public.preferences add constraint preferences_delivery_hour_check check (delivery_hour between 0 and 23);

-- Copy existing users' emails onto their profile.
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

-- New signups get their email on the profile automatically.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), new.email);
  insert into public.preferences (user_id) values (new.id);
  return new;
end $$;

-- Users may edit only their own profile details, never their email or plan.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, job_title, notice_period, search_urgency, onboarded) on public.profiles to authenticated;
-- Experience is now asked in years AND months. Safe to run more than once.
alter table public.preferences add column if not exists experience_months int not null default 0;
alter table public.preferences drop constraint if exists preferences_experience_months_check;
alter table public.preferences add constraint preferences_experience_months_check check (experience_months between 0 and 11);

-- 004: remember the day each person was last emailed, so a skipped run is caught up and nobody is emailed twice
alter table public.preferences add column if not exists last_digest_on date;

-- 005: "finish your setup" nudges (max two per person)
alter table public.preferences add column if not exists nudges_sent int not null default 0;
alter table public.preferences add column if not exists last_nudge_on date;
-- Tech stack on jobs and as an optional filter on preferences. Safe to run more than once.
alter table public.jobs add column if not exists tags text[] not null default '{}';
alter table public.jobs add column if not exists min_years int;
alter table public.preferences add column if not exists tech_stack text[] not null default '{}';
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

-- Migration 008: unused columns dropped (notice_period, search_urgency on profiles; min_salary, salary_currency,
-- salary_period, company_sizes, exclude_keywords on preferences). The create-table blocks above still list them for history.
grant all on public.email_log to service_role;
