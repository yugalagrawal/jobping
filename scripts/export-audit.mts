// Read-only export for match-quality analysis. Writes audit-output/audit.json (gitignored).
// Contains first names only: no emails, phone numbers or ids. Run:
//   node --env-file=.env.local node_modules/.bin/tsx scripts/export-audit.mts
// (.env.local needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)
import { createClient } from "@supabase/supabase-js";
import { mkdirSync, writeFileSync } from "node:fs";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function all(table: string, select: string): Promise<any[]> {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(select).range(from, from + 999);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}

const [profiles, prefs, matches, jobs] = await Promise.all([
  all("profiles", "id, full_name, plan, onboarded"),
  all("preferences", "user_id, titles, locations, work_modes, levels, experience_years, experience_months, company_types, tech_stack, sources, updated_at"),
  all("matches", "user_id, job_id, status, created_at"),
  all("jobs", "id, source, company, title, location, remote, min_years, tags, posted_at"),
]);

const pid = new Map<string, string>(); // anonymous user numbers
const anon = (id: string) => (pid.has(id) ? pid.get(id)! : (pid.set(id, `u${pid.size + 1}`), pid.get(id)!));
const name = new Map(profiles.map((p) => [p.id, String(p.full_name ?? "").split(" ")[0]]));
const jobById = new Map(jobs.map((j) => [j.id, j]));

const users = prefs.map((p) => ({ u: anon(p.user_id), firstName: name.get(p.user_id) ?? "", ...p, user_id: undefined,
  matches: matches.filter((m) => m.user_id === p.user_id).map((m) => ({ status: m.status, at: m.created_at, job: jobById.get(m.job_id) ?? null })) }));

mkdirSync("audit-output", { recursive: true });
writeFileSync("audit-output/audit.json", JSON.stringify({ exportedAt: new Date().toISOString(), users }, null, 1));
console.log(`wrote audit-output/audit.json: ${users.length} users, ${matches.length} matches, ${jobs.length} jobs`);
