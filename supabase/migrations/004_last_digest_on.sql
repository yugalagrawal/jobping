-- Remember the day each person was last emailed, so a skipped run is caught up and nobody is emailed twice. Safe to run more than once.
alter table public.preferences add column if not exists last_digest_on date;
