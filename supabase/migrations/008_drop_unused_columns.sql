-- Run ONLY after the matching code is deployed (the app no longer reads or writes these columns).
-- Safe to run twice (if exists). Removes fields whose screens were taken out of the product.
alter table public.profiles    drop column if exists notice_period, drop column if exists search_urgency;
alter table public.preferences drop column if exists min_salary,    drop column if exists salary_currency,
                               drop column if exists salary_period, drop column if exists company_sizes,
                               drop column if exists exclude_keywords;
