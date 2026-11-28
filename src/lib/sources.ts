export type SourceTier = "free" | "premium";

export interface SourceInfo {
  id: string;
  name: string;
  blurb: string;
  tier: SourceTier;
  live: boolean; // false = shown as "coming soon"
}

export const SOURCES: SourceInfo[] = [
  { id: "career_pages", name: "Company career pages", blurb: "Jobs straight from 50+ companies' own hiring pages (Greenhouse, Lever, Ashby).", tier: "free", live: true },
  { id: "weworkremotely", name: "We Work Remotely", blurb: "Remote jobs open anywhere in the world.", tier: "free", live: true },
  { id: "remotive", name: "Remotive", blurb: "Curated remote jobs, filtered to roles open from India.", tier: "free", live: true },
  { id: "remoteok", name: "RemoteOK", blurb: "Remote tech, product and design roles.", tier: "free", live: true },
  { id: "himalayas", name: "Himalayas", blurb: "Remote jobs with clear location rules.", tier: "free", live: true },
  { id: "google_jobs", name: "Google Jobs aggregator", blurb: "Wide coverage across thousands of employers and portals.", tier: "premium", live: false },
  { id: "adzuna", name: "Adzuna India", blurb: "Aggregated India listings with salary estimates.", tier: "premium", live: false },
  { id: "jooble", name: "Jooble", blurb: "Large aggregated listings across India and abroad.", tier: "premium", live: false },
];

export const FREE_SOURCE_IDS = SOURCES.filter((s) => s.tier === "free" && s.live).map((s) => s.id);

export const SOURCE_LABEL: Record<string, string> = Object.fromEntries(
  SOURCES.map((s) => [s.id, s.name]),
);

/** Deep links to big portals we do not scrape: opens their search pre-filled for the user. */
export function portalSearchLinks(title: string, location: string) {
  const q = encodeURIComponent(title);
  const l = encodeURIComponent(location || "India");
  const slug = (s: string) =>
    s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [
    { name: "LinkedIn", url: `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${l}&f_TPR=r86400` },
    { name: "Naukri", url: `https://www.naukri.com/${slug(title)}-jobs-in-${slug(location || "india")}` },
    { name: "Indeed", url: `https://in.indeed.com/jobs?q=${q}&l=${l}&fromage=1` },
    { name: "Wellfound", url: `https://wellfound.com/jobs?query=${q}` },
    { name: "Instahyre", url: `https://www.instahyre.com/search-jobs/?search=${q}` },
  ];
}
