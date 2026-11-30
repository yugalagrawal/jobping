import { enrichYears } from "./fetchers.ts";
import { INDIA_CITIES, jobMatches, LEVEL_ORDER, rankJobs, relatedTitles, userYears, yearsOk, type Prefs } from "./match.ts";
import { techOk } from "./tech.ts";
import type { Job } from "./types";

/**
 * Picks up to `limit` jobs for one person: the best matches first, then, only if there are too few,
 * gradually wider ones (neighbouring seniority, then closely related titles). Jobs that ask for much
 * more experience than the person has are always dropped.
 */
export async function selectJobs(jobs: Job[], prefs: Prefs, opts: { limit: number; seen?: Set<string> }): Promise<Job[]> {
  const years = userYears(prefs);
  const seen = opts.seen ?? new Set<string>();
  const chosen: Job[] = [];
  const chosenIds = new Set<string>();
  const keys = new Set<string>(); // same company + same title in several cities counts once

  // Neighbouring seniority: one level either side, never "head/director" unless they have 8+ years.
  const idx = prefs.levels.map((l) => LEVEL_ORDER.indexOf(l)).filter((i) => i >= 0);
  const wider = idx.length
    ? LEVEL_ORDER.filter((_, i) => i >= Math.min(...idx) - 1 && i <= Math.max(...idx) + 1 && (LEVEL_ORDER[i] !== "executive" || (years ?? 0) >= 8))
    : [];

  const tiers: Prefs[] = [
    prefs,
    { ...prefs, levels: wider },
    { ...prefs, levels: wider, titles: [...prefs.titles, ...relatedTitles(prefs.titles)] },
  ];
  // Last resort for people who picked specific cities: also show the other big Indian cities.
  if (prefs.work_modes.some((m) => m === "hybrid" || m === "onsite") && prefs.locations.length) {
    tiers.push({ ...tiers[2], locations: [...prefs.locations, ...INDIA_CITIES] });
  }

  for (const tier of tiers) {
    if (chosen.length >= opts.limit) break;
    const cands = rankJobs(jobs.filter((j) => !chosenIds.has(j.id) && !seen.has(j.id) && jobMatches(j, tier)), tier).slice(0, 150);
    await enrichYears(cands);
    const want = prefs.tech_stack ?? [];
    const hasTech = (j: Job) => !!want.length && (j.tags ?? []).some((t) => want.some((w) => w.toLowerCase() === t.toLowerCase()));
    if (want.length) cands.sort((a, b) => Number(hasTech(b)) - Number(hasTech(a))); // jobs that name their tech first
    for (const j of cands) {
      if (chosen.length >= opts.limit) break;
      if (!yearsOk(j, years)) continue;
      if (!techOk(j.tags, want)) continue;
      const key = `${j.company}|${j.title}`.toLowerCase();
      if (keys.has(key)) continue;
      keys.add(key); chosen.push(j); chosenIds.add(j.id);
    }
  }
  return chosen;
}
