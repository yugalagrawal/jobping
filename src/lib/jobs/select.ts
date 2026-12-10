import { enrichYears } from "./fetchers.ts";
import { INDIA_CITIES, jobMatches, LEVEL_ORDER, rankJobs, relatedTitles, userYears, yearsOk, type Prefs } from "./match.ts";
import { techOk } from "./tech.ts";
import type { Job } from "./types";

/** Most jobs one person gets at a time, and only jobs that fit ALL of their settings. */
export const MAX_RESULTS = 100;
/** When nothing matches exactly, at most this many close-but-not-exact jobs are shown instead. */
export const MAX_NEARBY = 3;

export interface Selection {
  /** Jobs that fit every setting (title, level, years, place, tech). Up to MAX_RESULTS. */
  exact: Job[];
  /** Only filled when `exact` is empty: up to MAX_NEARBY close jobs that may not match the title exactly. */
  nearby: Job[];
}

/**
 * Picks jobs for one person. Exact matches fill the list (never padded with weaker ones). Only when there is
 * not a single new exact match do we look wider, for a few "nearby" jobs. Jobs that ask for much more
 * experience than the person has, or are far above their level, are never shown in either list.
 */
export async function selectJobs(jobs: Job[], prefs: Prefs, opts: { limit?: number; seen?: Set<string>; seenKeys?: Set<string> } = {}): Promise<Selection> {
  const limit = Math.min(opts.limit ?? MAX_RESULTS, MAX_RESULTS);
  const years = userYears(prefs);
  const seen = opts.seen ?? new Set<string>();
  const keys = new Set<string>(opts.seenKeys ?? []); // same company + same title in several cities counts once, also across days
  const want = prefs.tech_stack ?? [];
  const lookAt = want.length ? 800 : 400; // a required tech drops many, so look at more

  async function pick(tier: Prefs, max: number, ids: Set<string>): Promise<Job[]> {
    const out: Job[] = [];
    const cands = rankJobs(jobs.filter((j) => !ids.has(j.id) && !seen.has(j.id) && jobMatches(j, tier)), tier).slice(0, lookAt);
    await enrichYears(cands);
    for (const j of cands) {
      if (out.length >= max) break;
      if (!yearsOk(j, years)) continue;
      if (!techOk(j, want)) continue; // a chosen tech must be in the title or description
      const key = `${j.company}|${j.title}`.toLowerCase();
      if (keys.has(key)) continue;
      keys.add(key); out.push(j); ids.add(j.id);
    }
    return out;
  }

  const ids = new Set<string>();
  const exact = await pick(prefs, limit, ids);
  if (exact.length) return { exact, nearby: [] };

  // Nothing exact: look a little wider, but never above the person's level or experience.
  const idx = prefs.levels.map((l) => LEVEL_ORDER.indexOf(l)).filter((i) => i >= 0);
  const wider = idx.length ? LEVEL_ORDER.filter((_, i) => i >= Math.min(...idx) - 1 && i <= Math.max(...idx)) : [];
  const tiers: Prefs[] = [
    { ...prefs, levels: wider },
    { ...prefs, levels: wider, titles: [...prefs.titles, ...relatedTitles(prefs.titles)] },
  ];
  if (prefs.work_modes.some((m) => m === "hybrid" || m === "onsite") && prefs.locations.length) {
    tiers.push({ ...tiers[1], locations: [...prefs.locations, ...INDIA_CITIES] });
  }
  const nearby: Job[] = [];
  for (const tier of tiers) {
    if (nearby.length >= MAX_NEARBY) break;
    nearby.push(...(await pick(tier, MAX_NEARBY - nearby.length, ids)));
  }
  return { exact: [], nearby };
}
