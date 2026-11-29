/** Weekly refresh: counts current open roles at each listed company that has a readable job board. */
import { writeFileSync } from "node:fs";
import { fetchAll } from "../src/lib/jobs/fetchers.ts";
import { COMPANIES_TOP100 } from "../src/data/companies.ts";

const { jobs } = await fetchAll(["career_pages"]);
const prefix = { greenhouse: "gh", lever: "lv", ashby: "ab", smartrecruiters: "sr" } as const;
const counts: Record<string, number> = {};
for (const c of COMPANIES_TOP100) {
  if (!c.ats) continue;
  const p = `${prefix[c.ats[0]]}-${c.ats[1]}-`;
  counts[c.name] = jobs.filter((j) => j.id.startsWith(p)).length;
}
writeFileSync(new URL("../src/data/open-roles.json", import.meta.url), JSON.stringify({ updatedAt: new Date().toISOString().slice(0, 10), counts }, null, 2) + "\n");
console.log(`wrote counts for ${Object.keys(counts).length} companies`);
