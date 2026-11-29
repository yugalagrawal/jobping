-- Experience is now asked in years AND months. Safe to run more than once.
alter table public.preferences add column if not exists experience_months int not null default 0;
alter table public.preferences drop constraint if exists preferences_experience_months_check;
alter table public.preferences add constraint preferences_experience_months_check check (experience_months between 0 and 11);
