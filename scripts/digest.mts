/**
 * Hourly job matching + email delivery. Run by GitHub Actions (see .github/workflows/daily.yml)
 * and also by the Vercel cron backup (src/app/api/cron/digest).
 * Usage: npx tsx scripts/digest.mts [--dry] [--all]
 */
import { runDigest } from "../src/lib/digest.ts";

await runDigest({ dry: process.argv.includes("--dry"), force: process.argv.includes("--all"), only: process.env.ONLY_EMAILS });
