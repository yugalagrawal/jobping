<div align="center">

# JobPing

**Set up your job search once. Get new matching jobs in your inbox every morning.**

Free, no app to install, no password to remember.

[Live site](https://jobping.yprojects.in) · [How it works](#how-it-works) · [Run it yourself](#run-it-yourself)

![Next.js](https://img.shields.io/badge/Next.js_16-000?logo=nextdotjs) ![React](https://img.shields.io/badge/React_19-149eca?logo=react&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind_4-38bdf8?logo=tailwindcss&logoColor=white) ![Supabase](https://img.shields.io/badge/Supabase-3ecf8e?logo=supabase&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088ff?logo=githubactions&logoColor=white)

![Top 100 companies page](docs/companies.png)

</div>

## Why I built it

Job hunting means opening ten tabs every day, re-typing the same search and skimming jobs you have already seen. JobPing does that loop for you. You tell it what you want once (titles, city or remote, years of experience, company type) and it emails only the **new** jobs that fit, at the hour you pick.

It is a real product with real users, built end to end as a solo PM-who-codes project: product thinking, UX, data pipeline, email, auth and deployment, all at ₹0/month.

## What it does

- **Conversational onboarding.** A short, chat-like flow (name, titles, where, experience in years and months, email time). Nothing to read, defaults everywhere.
- **Daily email at your hour.** Pick 8 AM or any hour (IST). Mail goes out only when there are new matches. One-click unsubscribe.
- **Instant first results.** Finishing onboarding runs your search immediately and emails your matches (up to 100), so day one is never empty.
- **Honest matching.** Titles understand short forms (PM, SDE, SSE, TPM). Jobs are filtered by the years of experience **written in the job description**: a "7+ years" role is not shown to someone with 4. You get every job that fits all your settings, up to 100, and the list is never padded with weaker ones. If nothing matches exactly, the email says **0 exact matches** and shows at most 3 nearby jobs that may not match your title exactly. Roles far above your experience or level are never shown.
- **A dashboard that stays tidy.** Matches show the date you received them, sort newest or oldest first, and a **Not for me** tab keeps hidden jobs one tap from coming back. Skill and tech-stack filters sharpen results.
- **One-tap portal searches.** For LinkedIn, Naukri, Indeed, Foundit, Glassdoor, Google Jobs, Wellfound and Instahyre, a button opens each with your search already filled in.
- **Top 100 companies.** A filterable, weekly-refreshed list of strong employers in India and worldwide, with live open-role counts.
- **Mobile first.** Designed for phones, with an add-to-home-screen prompt after your first results (installable web app).

## How it works

```mermaid
flowchart LR
  A[Company career pages<br/>Greenhouse · Lever · Ashby · SmartRecruiters] --> D
  B[Remote boards<br/>Remotive · RemoteOK · We Work Remotely<br/>Himalayas · Working Nomads · Jobicy · Jobspresso] --> D
  D[Fetch ~12,000 jobs<br/>once per run] --> E[Match engine<br/>title · level · location · company · years]
  E --> F[Rank, up to 100 exact]
  F --> G[(Supabase<br/>matches)]
  F --> H[Email via SMTP]
```

1. **Fetch.** A scheduled GitHub Actions job pulls every source once per run (about 12,000 open jobs in a few seconds). A failing source never breaks the others.
2. **Match.** `src/lib/jobs/match.ts` checks title (with synonyms and plurals), seniority, work mode, location and company filters. Descriptions are read for the experience a role asks for.
3. **Select.** `src/lib/jobs/select.ts` ranks by relevance and freshness, drops near-duplicates, and returns up to 100 exact matches. Only when there are none does it look wider (neighbouring level, related titles, other cities) for at most 3 nearby jobs.
4. **Deliver.** `scripts/digest.mts` runs hourly and emails each person at 9 AM IST. Matches are saved only after the email succeeds, so nobody misses a job or gets one twice.

## Stack

| Layer | Choice |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript, Tailwind 4 |
| Auth + data | Supabase: email OTP login, Postgres with row-level security |
| Scheduling | GitHub Actions (hourly digest, weekly company refresh) |
| Email | Nodemailer over SMTP: Brevo in production (login codes and the daily digest), Resend as an alternative |
| Hosting | Vercel |

## Run it yourself

```bash
git clone https://github.com/yugalagrawal/jobping && cd jobping
npm install
cp .env.example .env.local   # fill in your values
npm run dev
```

Leave the Supabase values empty to try the whole app in **demo mode** (fake data, sign in with code `123456`).

For a real setup:

1. Create a free Supabase project and run `supabase/schema.sql` in the SQL editor.
2. In Supabase, set Email OTP length to 6 and put `{{ .Token }}` in the "Magic Link" and "Confirm signup" email templates.
3. Choose an email sender: a dedicated Gmail with an app password (`bash scripts/setup-email.sh`, about 500 emails a day), or Resend with a verified domain.
4. Add the same values as GitHub Actions secrets so `.github/workflows/daily.yml` can send the daily emails.

Useful commands:

```bash
npx tsx scripts/digest.mts --dry   # see who would get what, send nothing
npm run smoke                      # live smoke and security checks
```

## Project layout

```
src/app/            pages: landing, onboarding, dashboard, settings, companies, legal
src/lib/jobs/       fetchers, match engine, selection, years-of-experience reader
src/lib/email.ts    email templates and sending
scripts/            hourly digest, weekly company refresh, setup helpers
supabase/           schema and migrations
```

## Roadmap

- Telegram alerts (code is in place, switched off for now)
- A verified sending domain for higher email volume
- Saved-job reminders and a weekly summary

## Built by

[Yugal Agarwal](https://www.linkedin.com/in/yugal11/), Product Manager who ships. [Portfolio](https://yugalagarwal.vercel.app/)
