import type { SupabaseClient } from "@supabase/supabase-js";
import { keysOf } from "./digest.ts";
import { digestEmail, emailConfigured, sendEmail, unsubscribeUrl } from "./email.ts";
import { logEmail, newEmailId, withOpenPixel } from "./email-log.ts";
import { fetchAll } from "./jobs/fetchers.ts";
import type { Prefs } from "./jobs/match.ts";
import { selectJobs } from "./jobs/select.ts";
import { FREE_SOURCE_IDS } from "./sources.ts";

const COOLDOWN_MS = 60 * 60_000; // one instant search per hour

export interface FoundJob { id: string; title: string; company: string; location: string; url: string; source: string; tags: string[]; minYears: number | null }
export type SearchResult =
  | { error: string; status: number }
  | { found: number; nearbyFound: number; scanned: number; jobs: FoundJob[]; emailed: boolean };

/**
 * Runs one person's search right now: finds their current matches, remembers them (so the daily email
 * never repeats them) and, if asked, emails them straight away.
 */
export async function searchNow(
  admin: SupabaseClient,
  uid: string,
  userEmail: string | null,
  opts: { email: boolean; siteUrl: string; force?: boolean },
): Promise<SearchResult> {
  const [{ data: prefs }, { data: profile }] = await Promise.all([
    admin.from("preferences").select("*").eq("user_id", uid).maybeSingle(),
    admin.from("profiles").select("plan, full_name").eq("id", uid).maybeSingle(),
  ]);
  if (!prefs || prefs.titles.length === 0) return { error: "Add a job title in Settings first.", status: 400 };

  if (!opts.force && prefs.last_search_at && Date.now() - new Date(prefs.last_search_at).getTime() < COOLDOWN_MS) {
    return { error: "You searched a moment ago. Try again in a little while.", status: 429 };
  }
  await admin.from("preferences").update({ last_search_at: new Date().toISOString() }).eq("user_id", uid);

  const plan = (profile?.plan ?? "free") as "free" | "premium";
  const sources = plan === "premium" ? (prefs.sources as string[]) : (prefs.sources as string[]).filter((s) => FREE_SOURCE_IDS.includes(s));
  const p: Prefs = { ...prefs, sources };

  const { jobs, stats } = await fetchAll(sources);
  const scanned = jobs.length;
  void stats;
  if (opts.force) await admin.from("matches").delete().eq("user_id", uid).eq("status", "new"); // start from a clean list
  const { data: seen } = await admin.from("matches").select("job_id, jobs(company, title)").eq("user_id", uid);
  const seenIds = new Set((seen ?? []).map((m: { job_id: string }) => m.job_id));
  const { exact, nearby } = await selectJobs(jobs, p, { seen: seenIds, seenKeys: keysOf(seen) });
  const fresh = exact.length ? exact : nearby; // 0 exact matches: up to 3 nearby jobs instead

  // Email them first, so we only mark them "emailed" when that really happened.
  let emailed = false;
  if (opts.email && fresh.length && userEmail && emailConfigured()) {
    const logId = newEmailId();
    try {
      const unsub = unsubscribeUrl(opts.siteUrl, uid);
      const mail = digestEmail({ name: profile?.full_name ?? "", jobs: exact, nearby, siteUrl: opts.siteUrl, unsubscribe: unsub, searchLabel: (prefs.titles as string[]).slice(0, 2).join(" / ") });
      await sendEmail({ to: userEmail, ...mail, html: withOpenPixel(mail.html, opts.siteUrl, logId), unsubscribeUrl: unsub });
      emailed = true;
      await logEmail(admin, { id: logId, userId: uid, kind: "first", status: "sent", jobs: fresh.length });
    } catch (e) {
      await logEmail(admin, { id: logId, userId: uid, kind: "first", status: "failed", error: (e as Error).message, jobs: fresh.length });
      console.error("instant email failed:", (e as Error).message);
    }
  }

  if (emailed) await admin.from("preferences").update({ last_digest_on: new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10) }).eq("user_id", uid); // today's email is done

  if (fresh.length) {
    await admin.from("jobs").upsert(
      fresh.map((j) => ({ id: j.id, source: j.source, company: j.company, title: j.title, location: j.location, url: j.url, remote: j.remote, tags: j.tags ?? [], min_years: j.minYears ?? null, posted_at: j.postedAt ? new Date(j.postedAt).toISOString() : null })),
      { onConflict: "id" },
    );
    const now = emailed ? new Date().toISOString() : null;
    await admin.from("matches").upsert(fresh.map((j) => ({ user_id: uid, job_id: j.id, notified_at: now })), { onConflict: "user_id,job_id", ignoreDuplicates: true });
  }

  return {
    found: exact.length, nearbyFound: exact.length ? 0 : nearby.length, scanned, emailed,
    jobs: fresh.map((j) => ({ id: j.id, title: j.title, company: j.company, location: j.location, url: j.url, source: j.source, tags: j.tags ?? [], minYears: j.minYears ?? null })),
  };
}
