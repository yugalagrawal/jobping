-- Track "finish your setup" nudges so nobody gets more than two. Safe to run more than once.
alter table public.preferences add column if not exists nudges_sent int not null default 0;
alter table public.preferences add column if not exists last_nudge_on date;
