import type { Job } from "./types";
import { findCompany } from "../../data/companies.ts";

export interface Prefs {
  titles: string[];
  locations: string[];
  work_modes: string[]; // remote | hybrid | onsite
  levels: string[]; // junior | mid | senior | lead | executive
  company_types?: string[]; // startup | scaleup | mnc | enterprise (empty = any)
  sources: string[];
  experience_years?: number | null;
  experience_months?: number | null;
  tech_stack?: string[]; // optional: only jobs that list one of these (jobs that list none are still shown)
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
  [/\bsse\b/, "senior software engineer"],
  [/\bsde ?-?(1|i)\b/, "software engineer"],
  [/\bsde ?-?(2|ii)\b/, "software engineer ii"],
  [/\bsde ?-?(3|iii)\b/, "senior software engineer"],
  [/\bfde\b/, "forward deployed engineer"],
  [/\bcsm\b/, "customer success manager"],
  [/\bsdr\b/, "sales development representative"],
  [/\btpm\b/, "technical program manager"],
  [/\bdba\b/, "database administrator"],
  [/\bba\b/, "business analyst"],
  [/\bem\b/, "engineering manager"],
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
    const words = expand(w).split(" ").filter((x) => x.length > 1).map((x) => (x.length > 3 && x.endsWith("s") && !x.endsWith("ss") ? x.slice(0, -1) : x)); // "engineers" finds "engineer"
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

/** What a chosen place should also find: "Delhi NCR" includes Gurgaon and Noida; spelling variants are the same city. */
const PLACE_ALIASES: [RegExp, string[]][] = [
  [/^(delhi ncr|ncr|delhi|new delhi|national capital region)$/, ["delhi", "new delhi", "ncr", "gurgaon", "gurugram", "noida", "greater noida", "ghaziabad", "faridabad"]],
  [/^(gurgaon|gurugram)$/, ["gurgaon", "gurugram"]],
  [/^(bangalore|bengaluru)$/, ["bangalore", "bengaluru"]],
  [/^(mumbai|bombay)$/, ["mumbai", "bombay", "navi mumbai", "thane"]],
  [/^(chennai|madras)$/, ["chennai", "madras"]],
  [/^(kolkata|calcutta)$/, ["kolkata", "calcutta"]],
  [/^(pune|poona)$/, ["pune", "poona"]],
  [/^(hyderabad|secunderabad)$/, ["hyderabad", "secunderabad"]],
];
export function placeTerms(p: string): string[] {
  const n = norm(p);
  const hit = PLACE_ALIASES.find(([re]) => re.test(n));
  return hit ? hit[1] : [n];
}

function locationMatches(job: Job, prefs: Prefs): boolean {
  const loc = norm(job.location);
  const wantsRemote = prefs.work_modes.includes("remote");
  const wantsPlace = prefs.work_modes.some((m) => m === "hybrid" || m === "onsite");
  const places = prefs.locations.map(norm).filter(Boolean);

  if (job.remote && wantsRemote) return true; // fetchers already keep only roles open to India
  if (!wantsPlace) return false;
  if (places.length === 0) return !job.remote ? true : false;
  return places.some((p) => {
    if (p === "global" || p === "global anywhere") return true; // anywhere in the world
    if (p === "india" || p === "india all cities") return INDIA_CITIES.some((c) => loc.includes(c)) || /\bindia\b/.test(loc);
    return placeTerms(p).some((t) => loc.includes(t)) || (p.includes(loc) && loc.length > 2);
  });
}

export function jobMatches(job: Job, prefs: Prefs): boolean {
  if (!prefs.sources.includes(job.source)) return false;
  if (!titleMatches(job.title, prefs.titles)) return false;
  if (!levelMatches(job.title, prefs.levels)) return false;
  // Company filters only apply to companies we know about; unknown companies are never hidden by them.
  const co = findCompany(job.company);
  if (co) {
    if (prefs.company_types?.length && !prefs.company_types.includes(co.kind)) return false;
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
    if (prefs.locations.some((p) => placeTerms(p).some((t) => loc.includes(t)))) s += 2;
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

/** Total full-time experience in years (e.g. 4 years 6 months = 4.5), or null if the person didn't say. */
export function userYears(p: Pick<Prefs, "experience_years" | "experience_months">): number | null {
  if (p.experience_years == null) return null;
  return p.experience_years + (p.experience_months ?? 0) / 12;
}

/**
 * A job asking for more experience than the person has, rounded UP to the next whole year, is skipped.
 * 3.5 years allows jobs asking up to 4. 4 years 1 month allows up to 5. Jobs that state no years stay.
 */
export function yearsOk(job: Job, years: number | null): boolean {
  if (years == null || job.minYears == null) return true;
  return job.minYears <= Math.ceil(years - 1e-9);
}

/** Closely related job titles, used only to fill the list when the exact titles return too few jobs. */
const RELATED: [RegExp, string[]][] = [
  [/product manager|product owner/, ["product owner", "technical product manager", "associate product manager", "product lead", "group product manager", "program manager"]],
  [/software engineer|developer|sde|sse/, ["software developer", "backend engineer", "frontend engineer", "full stack engineer", "fullstack engineer", "application engineer", "member of technical staff"]],
  [/data engineer/, ["analytics engineer", "big data engineer", "etl developer", "data platform engineer", "machine learning engineer"]],
  [/data scientist/, ["machine learning engineer", "applied scientist", "research scientist", "data analyst"]],
  [/data analyst|business analyst/, ["business intelligence analyst", "bi analyst", "insights analyst", "product analyst", "data analyst", "business analyst", "analytics analyst"]],
  [/designer|ux|ui/, ["product designer", "ux designer", "ui designer", "visual designer", "interaction designer"]],
  [/marketing/, ["growth manager", "brand manager", "content marketing manager", "performance marketing manager", "digital marketing manager"]],
  [/engineering manager/, ["software development manager", "head of engineering", "technical lead"]],
  [/sales|account executive/, ["business development", "account manager", "sales executive", "customer success"]],
  [/devops|sre/, ["site reliability engineer", "platform engineer", "cloud engineer", "infrastructure engineer"]],
];

export function relatedTitles(titles: string[]): string[] {
  const out = new Set<string>();
  for (const t of titles) {
    const e = expand(t);
    for (const [re, list] of RELATED) if (re.test(e)) list.forEach((x) => out.add(x));
  }
  return [...out].filter((x) => !titles.some((t) => expand(t) === x));
}

export const LEVEL_ORDER = ["junior", "mid", "senior", "lead", "executive"];

/** Used only to widen a too-short list to other big Indian cities. */
export const INDIA_CITIES = ["bangalore", "bengaluru", "mumbai", "delhi", "gurgaon", "gurugram", "noida", "hyderabad", "pune", "chennai", "kolkata", "ahmedabad", "india"];
