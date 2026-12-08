export type SourceTier = "free" | "premium";

export interface SourceInfo {
  id: string;
  name: string;
  blurb: string;
  tier: SourceTier;
  live: boolean; // false = shown as "coming soon"
  logo: string;
}

export const SOURCES: SourceInfo[] = [
  { id: "career_pages", logo: "/logos/greenhouse.png", name: "Company career pages", blurb: "Jobs straight from 85+ companies' own hiring pages (Greenhouse, Lever, Ashby, SmartRecruiters).", tier: "free", live: true },
  { id: "weworkremotely", logo: "/logos/weworkremotely.png", name: "We Work Remotely", blurb: "Remote jobs open anywhere in the world.", tier: "free", live: true },
  { id: "remotive", logo: "/logos/remotive.png", name: "Remotive", blurb: "Curated remote jobs, filtered to roles open from India.", tier: "free", live: true },
  { id: "remoteok", logo: "/logos/remoteok.png", name: "RemoteOK", blurb: "Remote tech, product and design roles.", tier: "free", live: true },
  { id: "himalayas", logo: "/logos/himalayas.png", name: "Himalayas", blurb: "Remote jobs with clear location rules.", tier: "free", live: true },
  { id: "workingnomads", logo: "/logos/workingnomads.png", name: "Working Nomads", blurb: "Hand-picked remote jobs across many fields.", tier: "free", live: true },
  { id: "jobicy", logo: "/logos/jobicy.png", name: "Jobicy", blurb: "Remote jobs open worldwide or from Asia-Pacific.", tier: "free", live: true },
  { id: "jobspresso", logo: "/logos/jobspresso.png", name: "Jobspresso", blurb: "Hand-picked remote jobs at interesting companies, many in marketing and content.", tier: "free", live: true },
];

/** Shown as logos on the home page. Every one of these returns real jobs today. */
export const AUTO_SOURCES: { name: string; logo: string }[] = [
  { name: "Greenhouse", logo: "/logos/greenhouse.png" },
  { name: "Lever", logo: "/logos/lever.png" },
  { name: "Ashby", logo: "/logos/ashby.png" },
  { name: "SmartRecruiters", logo: "/logos/smartrecruiters.png" },
  { name: "We Work Remotely", logo: "/logos/weworkremotely.png" },
  { name: "Remotive", logo: "/logos/remotive.png" },
  { name: "RemoteOK", logo: "/logos/remoteok.png" },
  { name: "Himalayas", logo: "/logos/himalayas.png" },
  { name: "Working Nomads", logo: "/logos/workingnomads.png" },
  { name: "Jobicy", logo: "/logos/jobicy.png" },
  { name: "Jobspresso", logo: "/logos/jobspresso.png" },
];

/** Big portals we do not copy listings from. We only open their search for the user. */
export const SEARCH_PORTALS: { name: string; logo: string }[] = [
  { name: "LinkedIn", logo: "/logos/linkedin.png" },
  { name: "Naukri", logo: "/logos/naukri.png" },
  { name: "Indeed", logo: "/logos/indeed.png" },
  { name: "Foundit", logo: "/logos/foundit.png" },
  { name: "Glassdoor", logo: "/logos/glassdoor.png" },
  { name: "Google Jobs", logo: "/logos/google.png" },
  { name: "Wellfound", logo: "/logos/wellfound.png" },
  { name: "Instahyre", logo: "/logos/instahyre.jpg" },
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
  const links = [
    { name: "LinkedIn", url: `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${l}&f_TPR=r86400` },
    { name: "Naukri", url: `https://www.naukri.com/${slug(title)}-jobs-in-${slug(location || "india")}` },
    { name: "Indeed", url: `https://in.indeed.com/jobs?q=${q}&l=${l}&fromage=1` },
    { name: "Foundit", url: `https://www.foundit.in/srp/results?query=${q}&locations=${encodeURIComponent((location || "india").toLowerCase())}` },
    { name: "Glassdoor", url: `https://www.glassdoor.co.in/Job/jobs.htm?sc.keyword=${q}&locKeyword=${l}` },
    { name: "Google Jobs", url: `https://www.google.com/search?q=${q}+jobs+in+${l}&ibp=htl;jobs` },
    { name: "Wellfound", url: `https://wellfound.com/jobs?query=${q}` },
    { name: "Instahyre", url: `https://www.instahyre.com/search-jobs/?search=${q}` },
  ];
  return links.map((l) => ({ ...l, logo: SEARCH_PORTALS.find((x) => x.name === l.name)?.logo ?? "" }));
}
