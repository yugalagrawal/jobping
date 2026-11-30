-- Tech stack on jobs and as an optional filter on preferences. Safe to run more than once.
alter table public.jobs add column if not exists tags text[] not null default '{}';
alter table public.jobs add column if not exists min_years int;
alter table public.preferences add column if not exists tech_stack text[] not null default '{}';
