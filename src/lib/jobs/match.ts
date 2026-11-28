import type { Job } from "./types";
import { findCompany } from "../../data/companies.ts";

export interface Prefs {
  titles: string[];
  exclude_keywords: string[];
  locations: string[];
  work_modes: string[]; // remote | hybrid | onsite
  levels: string[]; // junior | mid | senior | lead | executive
  company_types?: string[]; // startup | scaleup | mnc | enterprise (empty = any)
  company_sizes?: string[]; // <100 | 100-500 | 500-5k | 5k+ (empty = any)
  sources: string[];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#. ]+/g, " ").replace(/\s+/g, " ").trim();

/** Common abbreviations so "PM" finds "Product Manager" and vice versa. */
const SYNONYMS: [RegExp, string][] = [
  [/\bpm\b/, "product manager"],
  [/\bapm\b/, "associate product manager"],
  [/\bsde\b|\bswe\b/, "software engineer"],
  [/\bsr\b/, "senior"],
  [/\bjr\b/, "junior"],
  [/\bux\b/, "user experience"],
  [/\bqa\b/, "quality assurance"],
  [/\bhr\b/, "human resources"],
  [/\bml\b/, "machine learning"],
];
const expand = (s: string) => SYNONYMS.reduce((acc, [re, to]) => acc.replace(re, to), norm(s));

const LEVEL_RULES: Record<string, RegExp> = {
  junior: /\b(junior|jr|associate|entry|graduate|intern|trainee|fresher)\b/,
  mid: /\b(ii|2|mid|intermediate)\b/,
  senior: /\b(senior|sr|iii|3)\b/,
  lead: /\b(lead|principal|staff|group|manager of)\b/,
  executive: /\b(head|director|vp|vice president|chief|cxo)\b/,
};

function titleMatches(jobTitle: string, wanted: string[]): boolean {
  if (wanted.length === 0) return true;
  const t = expand(jobTitle);
  return wanted.some((w) => {
    const words = expand(w).split(" ").filter((x) => x.length > 1);
    return words.length > 0 && words.every((word) => t.includes(word));
  });
}

function levelMatches(jobTitle: string, levels: string[]): boolean {
  if (levels.length === 0) return true;
  const t = norm(jobTitle);
  const detected = Object.entries(LEVEL_RULES).filter(([, re]) => re.test(t)).map(([k]) => k);
  // A title with no seniority marker is treated as mid-level.
  const effective = detected.length ? detected : ["mid"];
  return levels.some((l) => effective.includes(l));
}

function locationMatches(job: Job, prefs: Prefs): boolean {
  const loc = norm(job.location);
  const wantsRemote = prefs.work_modes.includes("remote");
  const wantsPlace = prefs.work_modes.some((m) => m === "hybrid" || m === "onsite");
  const places = prefs.locations.map(norm).filter(Boolean);

  if (job.remote && wantsRemote) return true; // fetchers already keep only roles open to India
  if (!wantsPlace) return false;
  if (places.length === 0) return !job.remote ? true : false;
  return places.some((p) => loc.includes(p) || p.includes(loc) && loc.length > 2);
}

export function jobMatches(job: Job, prefs: Prefs): boolean {
  if (!prefs.sources.includes(job.source)) return false;
  if (!titleMatches(job.title, prefs.titles)) return false;
  const text = norm(`${job.title} ${job.company}`);
  if (prefs.exclude_keywords.some((k) => k.trim() && text.includes(norm(k)))) return false;
  if (!levelMatches(job.title, prefs.levels)) return false;
  // Company filters only apply to companies we know about; unknown companies are never hidden by them.
  const co = findCompany(job.company);
  if (co) {
    if (prefs.company_types?.length && !prefs.company_types.includes(co.kind)) return false;
    if (prefs.company_sizes?.length && !prefs.company_sizes.includes(co.size)) return false;
  }
  return locationMatches(job, prefs);
}

/** Newest and most-relevant first. */
export function rankJobs(jobs: Job[], prefs: Prefs): Job[] {
  const score = (j: Job) => {
    let s = 0;
    const t = expand(j.title);
    if (prefs.titles.some((w) => t.includes(expand(w)))) s += 3; // contiguous phrase match
    const loc = norm(j.location);
    if (prefs.locations.some((p) => loc.includes(norm(p)))) s += 2;
    if (j.postedAt) {
      const age = (Date.now() - new Date(j.postedAt).getTime()) / 86_400_000;
      if (age < 3) s += 2; else if (age < 10) s += 1;
    }
    return s;
  };
  return [...jobs].sort((a, b) => score(b) - score(a));
}

/** Maps years of full-time experience to the job levels worth showing (own level plus one stretch level). */
export function levelsForYears(years: number | null | undefined): string[] {
  if (years == null || Number.isNaN(years)) return [];
  if (years < 2) return ["junior", "mid"];
  if (years < 5) return ["mid", "senior"];
  if (years < 12) return ["senior", "lead"];
  return ["lead", "executive"];
}

export const LEVEL_LABEL: Record<string, string> = {
  junior: "Junior", mid: "Mid-level", senior: "Senior", lead: "Lead / Staff", executive: "Head / Director+",
};
