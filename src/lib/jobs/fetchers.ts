import { COMPANIES } from "./companies.ts";
import type { Job } from "./types";
import { extractTech } from "./tech.ts";
import { extractMinYears, htmlToText } from "./years.ts";

const UA = { "User-Agent": "Mozilla/5.0 (compatible; JobPingBot/1.0)" };

async function getJson<T>(url: string, tries = 2): Promise<T> {
  let err: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return (await res.json()) as T;
    } catch (e) {
      err = e;
    }
  }
  throw err;
}

async function getText(url: string): Promise<string> {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

/** Years asked for and technologies mentioned, read from the ad text. */
const TEXT_KEEP = 12_000;
const plainText = (s: string) => (s.includes("<") || s.includes("&lt;") ? htmlToText(s) : s).slice(0, TEXT_KEEP).toLowerCase();
const yt = (text: string, title = text.split("\n")[0]) => ({ minYears: extractMinYears(text), tags: extractTech(text, 6, title), text: plainText(text) });

const REMOTE_RE = /remote|anywhere|worldwide|work from home|wfh/i;

/** Remote roles are only useful from India when open worldwide / APAC / India. */
export const OPEN_TO_INDIA = /india|bangalore|bengaluru|mumbai|delhi|gurgaon|gurugram|noida|hyderabad|pune|chennai|worldwide|anywhere|global|apac|asia/i;

/** Remote counts only if open to India/worldwide, or plain "Remote" with no region attached. */
const remoteOk = (loc: string) => {
  const l = (loc || "").trim();
  return REMOTE_RE.test(l) && (OPEN_TO_INDIA.test(l) || /^(fully |100% )?remote$/i.test(l));
};

// --- Company career pages ---------------------------------------------------
async function careerPages(): Promise<Job[]> {
  const batches = await Promise.allSettled(
    COMPANIES.map(async (c): Promise<Job[]> => {
      if (c.ats === "greenhouse") {
        const d = await getJson<{ jobs: { id: number; title: string; location?: { name?: string }; absolute_url: string; updated_at?: string }[] }>(
          `https://boards-api.greenhouse.io/v1/boards/${c.slug}/jobs`,
        );
        return d.jobs.map((j) => ({
          id: `gh-${c.slug}-${j.id}`, source: "career_pages", company: c.name, title: j.title,
          location: j.location?.name ?? "", url: j.absolute_url, remote: remoteOk(j.location?.name ?? ""), postedAt: j.updated_at,
        }));
      }
      if (c.ats === "lever") {
        const d = await getJson<{ id: string; text: string; categories?: { location?: string; commitment?: string }; hostedUrl: string; createdAt?: number; workplaceType?: string; descriptionPlain?: string; additionalPlain?: string; lists?: { text?: string; content?: string }[] }[]>(
          `https://api.lever.co/v0/postings/${c.slug}?mode=json`,
        );
        return d.map((j) => ({
          id: `lv-${c.slug}-${j.id}`, source: "career_pages", company: c.name, title: j.text,
          location: j.categories?.location ?? "", url: j.hostedUrl,
          remote: remoteOk(j.categories?.location ?? "") || (j.workplaceType === "remote" && !j.categories?.location),
          postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : undefined,
          ...yt(`${j.text}\n${j.descriptionPlain ?? ""}\n${(j.lists ?? []).map((l) => `${l.text ?? ""} ${l.content ?? ""}`).join("\n")}\n${j.additionalPlain ?? ""}`),
        }));
      }
      if (c.ats === "smartrecruiters") {
        // Paginated; capped so one huge employer cannot slow the whole run.
        const out: Job[] = [];
        for (let offset = 0; offset < 500; offset += 100) {
          const d = await getJson<{ totalFound: number; content: { id: string; name: string; releasedDate?: string; location?: { city?: string; country?: string; remote?: boolean; fullLocation?: string } }[] }>(
            `https://api.smartrecruiters.com/v1/companies/${c.slug}/postings?limit=100&offset=${offset}`,
          );
          for (const j of d.content ?? []) {
            const loc = j.location?.fullLocation || [j.location?.city, j.location?.country].filter(Boolean).join(", ");
            out.push({
              id: `sr-${c.slug}-${j.id}`, source: "career_pages", company: c.name, title: j.name, location: loc,
              url: `https://jobs.smartrecruiters.com/${c.slug}/${j.id}`,
              remote: remoteOk(`${loc}${j.location?.remote ? " Remote" : ""}`) || (!!j.location?.remote && !loc),
              postedAt: j.releasedDate,
            });
          }
          if (offset + 100 >= d.totalFound) break;
        }
        return out;
      }
      const d = await getJson<{ jobs: { id: string; title: string; location?: string; isRemote?: boolean; jobUrl: string; publishedAt?: string; descriptionPlain?: string; descriptionHtml?: string }[] }>(
        `https://api.ashbyhq.com/posting-api/job-board/${c.slug}`,
      );
      return d.jobs.map((j) => ({
        id: `ab-${c.slug}-${j.id}`, source: "career_pages", company: c.name, title: j.title,
        location: `${j.location ?? ""}${j.isRemote ? " Remote" : ""}`.trim(), url: j.jobUrl,
        remote: remoteOk(`${j.location ?? ""}${j.isRemote ? " Remote" : ""}`) || (!!j.isRemote && !j.location), postedAt: j.publishedAt,
        ...yt(`${j.title}\n${j.descriptionPlain ?? j.descriptionHtml ?? ""}`),
      }));
    }),
  );
  return batches.flatMap((b) => (b.status === "fulfilled" ? b.value : []));
}

// --- Remote job boards ------------------------------------------------------
async function remotive(): Promise<Job[]> {
  const d = await getJson<{ jobs: { id: number; title: string; company_name: string; candidate_required_location: string; url: string; publication_date: string; description?: string }[] }>(
    "https://remotive.com/api/remote-jobs?limit=500",
  );
  return d.jobs
    .filter((j) => OPEN_TO_INDIA.test(j.candidate_required_location || ""))
    .map((j) => ({
      id: `rm-${j.id}`, source: "remotive", company: j.company_name.trim(), title: j.title,
      location: j.candidate_required_location || "Remote", url: j.url, remote: true, postedAt: j.publication_date, ...yt(`${j.title}\n${j.description ?? ""}`),
    }));
}

async function remoteok(): Promise<Job[]> {
  const d = await getJson<{ id?: string; position?: string; company?: string; location?: string; url?: string; date?: string; description?: string }[]>("https://remoteok.com/api");
  return d
    .filter((j) => j.position && j.url && (!j.location || OPEN_TO_INDIA.test(j.location)))
    .map((j) => ({
      id: `ro-${j.id}`, source: "remoteok", company: j.company ?? "", title: j.position!,
      location: j.location || "Remote", url: j.url!, remote: true, postedAt: j.date, ...yt(`${j.position}\n${j.description ?? ""}`),
    }));
}

async function weworkremotely(): Promise<Job[]> {
  const cats = ["remote-product-jobs", "remote-programming-jobs", "remote-design-jobs", "remote-marketing-jobs", "remote-sales-and-marketing-jobs", "remote-customer-support-jobs", "remote-devops-sysadmin-jobs", "remote-management-and-finance-jobs"];
  const feeds = await Promise.allSettled(cats.map((c) => getText(`https://weworkremotely.com/categories/${c}.rss`)));
  const out: Job[] = [];
  for (const f of feeds) {
    if (f.status !== "fulfilled") continue;
    for (const m of f.value.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const block = m[1];
      const tag = (t: string) => decode(block.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`))?.[1] ?? "");
      const full = tag("title");
      const i = full.indexOf(": ");
      const company = i > 0 ? full.slice(0, i) : "";
      const title = i > 0 ? full.slice(i + 2) : full;
      const region = tag("region");
      if (region && !OPEN_TO_INDIA.test(region)) continue;
      out.push({ id: `ww-${tag("guid")}`, source: "weworkremotely", company, title, location: region || "Remote", url: tag("link"), remote: true, postedAt: tag("pubDate") ? new Date(tag("pubDate")).toISOString() : undefined, ...yt(`${title}\n${tag("description")}`) });
    }
  }
  return out;
}

async function himalayas(): Promise<Job[]> {
  const out: Job[] = [];
  for (let off = 0; off < 200; off += 20) {
    const d = await getJson<{ jobs: { title: string; companyName: string; locationRestrictions?: string[]; applicationLink: string; guid: string; pubDate?: number; description?: string; excerpt?: string }[] }>(
      `https://himalayas.app/jobs/api?limit=20&offset=${off}`,
    );
    for (const j of d.jobs ?? []) {
      const restr = (j.locationRestrictions ?? []).join(", ");
      if (restr && !OPEN_TO_INDIA.test(restr)) continue;
      out.push({ id: `hm-${j.guid}`, source: "himalayas", company: j.companyName, title: j.title, location: restr || "Worldwide", url: j.applicationLink, remote: true, postedAt: j.pubDate ? new Date(j.pubDate * 1000).toISOString() : undefined, ...yt(`${j.title}\n${j.description ?? j.excerpt ?? ""}`) });
    }
  }
  return out;
}


async function workingnomads(): Promise<Job[]> {
  const d = await getJson<{ url: string; title: string; company_name: string; location?: string; pub_date?: string; description?: string }[]>("https://www.workingnomads.com/api/exposed_jobs/");
  return d
    .filter((j) => j.location && OPEN_TO_INDIA.test(j.location))
    .map((j) => ({
      id: `wn-${j.url}`, source: "workingnomads", company: j.company_name, title: j.title,
      location: j.location!, url: j.url, remote: true, postedAt: j.pub_date ? new Date(j.pub_date).toISOString() : undefined, ...yt(`${j.title}\n${j.description ?? ""}`),
    }));
}

async function jobicy(): Promise<Job[]> {
  // Ask separately for worldwide, Asia-Pacific and India listings, plus marketing and sales. Jobs not open from India are filtered out below.
  const feeds = await Promise.allSettled(
    ["geo=anywhere", "geo=apac", "geo=india", "industry=marketing", "industry=sales"].map((q) => getJson<{ jobs: { id: number; url: string; jobTitle: string; companyName: string; jobGeo?: string; pubDate?: string; jobDescription?: string; jobExcerpt?: string }[] }>(`https://jobicy.com/api/v2/remote-jobs?count=100&${q}`)),
  );
  const out: Job[] = [];
  for (const f of feeds) {
    if (f.status !== "fulfilled") continue;
    for (const j of f.value.jobs ?? []) {
      if (j.jobGeo && !OPEN_TO_INDIA.test(j.jobGeo)) continue;
      out.push({ id: `jc-${j.id}`, source: "jobicy", company: j.companyName, title: j.jobTitle, location: j.jobGeo || "Remote", url: j.url, remote: true, postedAt: j.pubDate, ...yt(`${j.jobTitle}\n${j.jobDescription ?? j.jobExcerpt ?? ""}`) });
    }
  }
  return out;
}

async function jobspresso(): Promise<Job[]> {
  const xml = await getText("https://jobspresso.co/feed/?post_type=job_listing");
  const out: Job[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = m[1];
    const tag = (t: string) => block.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? "";
    const creator = decode(tag("dc:creator")); // "Company<br>⚲&nbsp;Region, Region"
    const [companyRaw, regionRaw = ""] = creator.split(/<br\s*\/?>/i);
    const region = regionRaw.replace(/⚲|&nbsp;|\u00a0/g, " ").trim();
    if (region && !OPEN_TO_INDIA.test(region)) continue;
    const title = decode(tag("title"));
    const url = decode(tag("link"));
    if (!title || !url) continue;
    const body = decode(tag("content:encoded"));
    out.push({ id: `jp-${url}`, source: "jobspresso", company: companyRaw.replace(/<[^>]+>/g, "").trim(), title, location: region || "Remote", url, remote: true, postedAt: tag("pubDate") ? new Date(tag("pubDate")).toISOString() : undefined, ...yt(`${title}\n${body}`) });
  }
  return out;
}

export const FETCHERS: Record<string, () => Promise<Job[]>> = {
  career_pages: careerPages,
  remotive,
  remoteok,
  weworkremotely,
  himalayas,
  workingnomads,
  jobicy,
  jobspresso,
};

/** Fetch every requested source in parallel. A failing source never breaks the others. */
export async function fetchAll(sourceIds: string[]) {
  const stats: Record<string, number | string> = {};
  const results = await Promise.all(
    sourceIds.map(async (id) => {
      const fn = FETCHERS[id];
      if (!fn) return [] as Job[];
      try {
        const jobs = await fn();
        stats[id] = jobs.length;
        return jobs;
      } catch (e) {
        stats[id] = `failed: ${(e as Error).message}`;
        return [] as Job[];
      }
    }),
  );
  const map = new Map<string, Job>();
  for (const j of results.flat()) if (j.url && j.title) map.set(j.id, j);
  return { jobs: [...map.values()], stats };
}

/**
 * Greenhouse and SmartRecruiters only give descriptions one job at a time, so we read them just for the
 * jobs that already matched someone's search. Fills in `minYears` (null = none stated or unreadable).
 */
export async function enrichYears(jobs: Job[], concurrency = 12): Promise<void> {
  const todo = jobs.filter((j) => j.minYears === undefined);
  let next = 0;
  const one = async (j: Job) => {
    try {
      const gh = j.id.match(/^gh-(.+)-(\d+)$/);
      if (gh) {
        const d = await getJson<{ content?: string }>(`https://boards-api.greenhouse.io/v1/boards/${gh[1]}/jobs/${gh[2]}`, 1);
        const t = htmlToText(`${j.title}\n${d.content ?? ""}`); j.minYears = extractMinYears(t); j.tags = extractTech(t, 6, j.title); j.text = t.slice(0, TEXT_KEEP).toLowerCase();
        return;
      }
      const sr = j.url.match(/jobs\.smartrecruiters\.com\/([^/]+)\/([^/?]+)/);
      if (sr) {
        const d = await getJson<{ jobAd?: { sections?: Record<string, { text?: string }> } }>(`https://api.smartrecruiters.com/v1/companies/${sr[1]}/postings/${sr[2]}`, 1);
        const t = htmlToText(`${j.title}\n${Object.values(d.jobAd?.sections ?? {}).map((s) => s.text ?? "").join("\n")}`); j.minYears = extractMinYears(t); j.tags = extractTech(t, 6, j.title); j.text = t.slice(0, TEXT_KEEP).toLowerCase();
        return;
      }
      j.minYears = null; j.tags = extractTech(j.title);
    } catch {
      j.minYears = null; j.tags = j.tags ?? []; // could not read it: keep the job rather than hide it
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, async () => {
    while (next < todo.length) await one(todo[next++]);
  }));
}
