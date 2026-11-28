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
