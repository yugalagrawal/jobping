# JobPing

Daily job matches from company career pages and remote job boards, delivered to Telegram.
Next.js 16 + Supabase + Resend (email) + GitHub Actions (hourly digest). Telegram alerts are on hold ("coming soon"); the bot code is kept but unused.

## Setup
1. Create a free Supabase project. SQL Editor: run `supabase/schema.sql`.
2. Copy `.env.example` to `.env.local` and fill in the values.
3. Create a NEW Telegram bot with @BotFather. Put its token and username in `.env.local`.
4. `npm install && npm run dev`
5. Set the Telegram webhook once the site is deployed:
   `curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" -d url=$SITE/api/telegram/webhook -d secret_token=$TELEGRAM_WEBHOOK_SECRET`
6. Add the same secrets to the GitHub repo (Settings -> Secrets) for `.github/workflows/daily.yml`.

## Email code login (important)
Login uses a 6-digit email code. In Supabase: Authentication -> Emails -> Templates, edit **both** "Magic Link" and "Confirm signup" so the body contains `{{ .Token }}`, e.g.:

    <h2>Your JobPing code</h2><p>Enter this code to continue: <b>{{ .Token }}</b></p>

Also set Authentication -> Sign In / Providers -> Email -> **Email OTP length = 6** (default is 8) and OTP expiration 600s.

Email sending: Gmail SMTP (app password) is a stop-gap with a ~500 emails/day cap. Authentication -> Rate Limits: emails/h = 100, min interval per user = 60s. Before real launch move to a transactional sender (Resend/SES with a verified domain) and enable CAPTCHA (Attack Protection).

## Top 100 companies
`src/data/companies.ts` holds the list (exactly 100). Review it weekly, bump `LIST_REVIEWED`, push. `.github/workflows/weekly.yml` refreshes open-role counts every Monday.

## Daily email
- `scripts/digest.mts` runs every hour (`.github/workflows/daily.yml`). It emails each person at the hour they chose (IST), only if they have new matches.
- Needs these secrets (GitHub Actions and your `.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM` (e.g. `JobPing <jobs@yourdomain.com>`), `NEXT_PUBLIC_SITE_URL`.
- Free sender (no domain): a dedicated Gmail + app password. Run `bash scripts/setup-email.sh` (writes `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` to `.env.local`; add the same as GitHub secrets). ~500 emails/day cap.
- Resend only emails arbitrary people after you verify a domain. Before that, `EMAIL_FROM="JobPing <onboarding@resend.dev>"` can email only the Resend account owner (good for testing).
- Manual run: `npx tsx scripts/digest.mts --all` (everyone now) or `--dry` (no sending).
- Database: run `supabase/migrations/002_email_digest.sql` (already part of `schema.sql`).

## How it works
- `src/lib/jobs/*`: fetchers for ATS boards + remote job boards, and the matching engine.
- `scripts/digest.mts`: fetches each source once, matches against every user, sends Telegram digests.
- `src/app/api/search-now`: instant first search so the dashboard is never empty.
