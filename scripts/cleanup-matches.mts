// Removes un-actioned ("new") matches that break the current experience rules (too senior a title, or asks for more years).
// Dry run by default: node --env-file=.env.local node_modules/.bin/tsx scripts/cleanup-matches.mts [--apply]
import { createClient } from "@supabase/supabase-js";
import { tooSenior, userYears, yearsOk } from "../src/lib/jobs/match.ts";

const apply = process.argv.includes("--apply");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function all(table: string, select: string, f?: (q: any) => any): Promise<any[]> {
  const out = [];
  for (let from = 0; ; from += 1000) {
    let q = db.from(table).select(select).range(from, from + 999); if (f) q = f(q);
    const { data, error } = await q; if (error) throw error;
    out.push(...(data ?? [])); if (!data || data.length < 1000) return out;
  }
}
const prefs = await all("preferences", "user_id, experience_years, experience_months");
const jobs = new Map((await all("jobs", "id, title, min_years")).map((j) => [j.id, j]));
const matches = await all("matches", "user_id, job_id", (q) => q.eq("status", "new"));
const years = new Map(prefs.map((p) => [p.user_id, userYears(p)]));
const bad = matches.filter((m) => {
  const j = jobs.get(m.job_id); const y = years.get(m.user_id) ?? null;
  return j && y != null && (tooSenior(j.title, y) || !yearsOk({ title: j.title, minYears: j.min_years } as never, y));
});
console.log(`${bad.length} of ${matches.length} un-actioned matches break the rules.`);
if (!apply) { console.log("Dry run. Add --apply to delete them."); process.exit(0); }
for (const m of bad) await db.from("matches").delete().eq("user_id", m.user_id).eq("job_id", m.job_id);
console.log("deleted.");
