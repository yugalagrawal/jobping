import { cookies } from "next/headers";
import { enrichYears, fetchAll } from "@/lib/jobs/fetchers";
import { jobMatches, rankJobs, type Prefs } from "@/lib/jobs/match";
import { FREE_SOURCE_IDS } from "@/lib/sources";
import type { MatchRow } from "@/components/MatchCard";

/** Demo mode exists only for local development before Supabase is connected. Never active in production. */
export const DEMO_CODE = "123456";
export const demoEnabled = () => !process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NODE_ENV !== "production";

export async function isDemoSession() {
  return demoEnabled() && (await cookies()).get("jp_demo")?.value === "1";
}

export const DEMO_PREFS = {
  titles: ["Product Manager"],
  exclude_keywords: ["intern", "analyst"],
  locations: ["Bangalore"],
  work_modes: ["remote", "hybrid"],
  levels: ["mid", "senior"],
  experience_years: 4 as number | null,
  experience_months: 0,
  company_types: [] as string[],
  company_sizes: [] as string[],
  delivery_hour: 8,
  email_digest: true,
  min_salary: 4000000 as number | null,
  salary_currency: "INR",
  tech_stack: [] as string[],
  sources: FREE_SOURCE_IDS,
  active: true,
  last_search_at: null as string | null,
};

const g = globalThis as unknown as { __demoJobs?: { at: number; rows: MatchRow[]; scanned: number } };

/** Real jobs from the live fetchers, matched against the demo preferences. Cached for 10 minutes. */
export async function getDemoMatches() {
  if (g.__demoJobs && Date.now() - g.__demoJobs.at < 10 * 60_000) return g.__demoJobs;
  const { jobs } = await fetchAll(FREE_SOURCE_IDS);
  const p: Prefs = DEMO_PREFS;
  const top = rankJobs(jobs.filter((j) => jobMatches(j, p)), p).slice(0, 12);
  await enrichYears(top); // reads each ad for tech and years, like the real search does
  const rows: MatchRow[] = top.map((j, i) => ({
    job_id: j.id,
    status: i === 1 ? "saved" : "new",
    created_at: new Date(Date.now() - (i < 5 ? 0 : i < 9 ? 86_400_000 : 2 * 86_400_000)).toISOString(),
    jobs: { title: j.title, company: j.company, location: j.location, url: j.url, source: j.source, remote: j.remote, posted_at: j.postedAt ?? null, tags: j.tags ?? [], min_years: j.minYears ?? null },
  }));
  g.__demoJobs = { at: Date.now(), rows, scanned: jobs.length };
  return g.__demoJobs;
}
