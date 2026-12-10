import { createClient } from "@supabase/supabase-js";
import { fetchAll } from "./jobs/fetchers.ts";
import type { Prefs } from "./jobs/match.ts";
import { selectJobs } from "./jobs/select.ts";
import { DELIVERY_HOUR } from "./delivery.ts";
import { FREE_SOURCE_IDS } from "./sources.ts";
import { logEmail, newEmailId, withOpenPixel } from "./email-log.ts";
import { digestEmail, emailConfigured, emailProvider, quietEmail, sendEmail, unsubscribeUrl } from "./email.ts";

/** company|title of jobs already sent, so the same role in another city is not sent again. */
export const keysOf = (rows: unknown): Set<string> =>
  new Set(((rows ?? []) as { jobs: { company: string; title: string } | { company: string; title: string }[] | null }[]).flatMap((m) => [m.jobs].flat().flatMap((j) => (j ? [`${j.company}|${j.title}`.toLowerCase()] : []))));
type PrefsRow = Prefs & { user_id: string; delivery_hour: number; email_digest: boolean; last_digest_on: string | null; nudges_sent: number | null; last_nudge_on: string | null };
type Row = PrefsRow & { email: string | null; name: string; plan: "free" | "premium"; onboarded: boolean; verified: boolean; joinedAt: number };

/** Matching + email delivery. Safe to call any time: each person is emailed once a day once their hour has come. */
export async function runDigest(opts: { dry?: boolean; force?: boolean; only?: string } = {}) {
const dry = !!opts.dry;
const force = !!opts.force;
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
// Read in pages of 1000 so this keeps working beyond a thousand users.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function all<T>(table: string, select: string, filter?: (q: any) => any): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    let q = db.from(table).select(select).range(from, from + 999);
    if (filter) q = filter(q);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return out;
  }
}

const istNow = new Date(Date.now() + 5.5 * 3_600_000);
const istHour = istNow.getUTCHours(); // current hour in India
const today = istNow.toISOString().slice(0, 10); // today's date in India
const [prefRows, profs] = await Promise.all([
  all<PrefsRow>("preferences", "*", (q) => q.eq("active", true).eq("email_digest", true)),
  all<{ id: string; plan: "free" | "premium"; email: string | null; full_name: string | null; onboarded: boolean | null }>("profiles", "id, plan, email, full_name, onboarded"),
]);
// Only people who finished login (verified their email) are ever emailed.
const authUsers = new Map<string, { verified: boolean; joinedAt: number }>();
for (let page = 1; ; page++) {
  const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw error;
  for (const u of data.users) authUsers.set(u.id, { verified: !!u.email_confirmed_at || !!u.last_sign_in_at, joinedAt: new Date(u.created_at).getTime() });
  if (data.users.length < 1000) break;
}
const profOf = new Map(profs.map((p) => [p.id, p]));
const only = (opts.only ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean); // manual run for specific people
const rows: Row[] = prefRows
  // Due = 9 AM India time has come (or passed, if a run was skipped) and they have not been emailed today. Safe to run any time.
  .filter((p) => force || (istHour >= DELIVERY_HOUR && p.last_digest_on !== today))
  .map((p) => {
    const pr = profOf.get(p.user_id);
    const au = authUsers.get(p.user_id);
    return { ...p, email: pr?.email ?? null, name: pr?.full_name ?? "", plan: pr?.plan ?? "free", onboarded: !!pr?.onboarded, verified: !!au?.verified, joinedAt: au?.joinedAt ?? Date.now() };
  })
  .filter((r) => r.verified)
  .filter((r) => !only.length || (r.email && only.includes(r.email.toLowerCase())));

// Enforce plan limits on sources, whatever is stored in preferences.
for (const r of rows) {
  if (r.plan !== "premium") r.sources = r.sources.filter((s) => FREE_SOURCE_IDS.includes(s));
}

console.log(`${prefRows.length} users with daily email on; ${rows.length} due ${force ? "(manual run, all)" : `by ${istHour}:00 IST`}`);
if (!rows.length) return { sent: 0, failed: 0, due: 0 };

const configured = emailConfigured();
if (!configured && !dry) console.warn("Email is NOT configured (set SMTP_USER + SMTP_PASS, or RESEND_API_KEY + EMAIL_FROM). Nothing will be sent or recorded.");
else if (!dry) console.log(`sending through: ${emailProvider()}`);

const needed = [...new Set(rows.flatMap((r) => r.sources))];
const { jobs, stats } = await fetchAll(needed);
console.log(`fetched ${jobs.length} jobs`, stats);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let sent = 0, failed = 0;
// A provider-wide limit hits every remaining user too, so stop instead of hammering it. Nothing is recorded, so the next run retries.
const isLimit = (e: unknown) => /limit exceeded|5\.4\.5|quota|too many/i.test((e as Error).message);
for (const r of rows) {
  // Not set up yet (no finished onboarding or no job title): never a daily email, at most two friendly nudges.
  if (!(r.onboarded && r.titles.length > 0)) {
    const n = r.nudges_sent ?? 0;
    const daysSinceJoin = (Date.now() - r.joinedAt) / 86_400_000;
    const daysSinceNudge = r.last_nudge_on ? (Date.parse(today) - Date.parse(r.last_nudge_on)) / 86_400_000 : Infinity;
    const nudgeDue = n < 2 && (n === 0 ? daysSinceJoin >= 0.75 : daysSinceNudge >= 3);
    if (!nudgeDue) continue;
    console.log(`user ${r.user_id.slice(0, 8)}: not set up, sending nudge ${n + 1} of 2`);
    if (dry || !configured || !r.email) continue;
    const unsub = unsubscribeUrl(SITE, r.user_id);
    const mail = quietEmail({ name: r.name.trim() || r.email || "", siteUrl: SITE, unsubscribe: unsub, searchLabel: "", needsTitles: true }); // greets by name, or by email address when no name was given
    const logId = newEmailId();
    try {
      await sendEmail({ to: r.email, ...mail, html: withOpenPixel(mail.html, SITE, logId), unsubscribeUrl: unsub });
      await logEmail(db, { id: logId, userId: r.user_id, kind: "setup", status: "sent" });
    } catch (e) {
      failed++;
      await logEmail(db, { id: logId, userId: r.user_id, kind: "setup", status: "failed", error: (e as Error).message });
      console.error(`nudge failed for ${r.user_id.slice(0, 8)}:`, (e as Error).message);
      if (isLimit(e)) { console.error("Email provider limit reached: stopping this run, will retry next run."); break; }
      continue;
    }
    await db.from("preferences").update({ nudges_sent: n + 1, last_nudge_on: today, last_digest_on: today }).eq("user_id", r.user_id);
    sent++;
    await sleep(600);
    continue;
  }

  const { data: seen } = await db.from("matches").select("job_id, jobs(company, title)").eq("user_id", r.user_id);
  const seenIds = new Set((seen ?? []).map((m) => m.job_id));
  const seenKeys = keysOf(seen);
  const { exact: fresh, nearby } = await selectJobs(jobs, r, { seen: seenIds, seenKeys });
  const shown = fresh.length ? fresh : nearby; // 0 exact matches: up to 3 nearby jobs instead
  // The last few jobs from earlier emails, shown at the bottom of today's email (taken before today's matches are recorded).
  const { data: pastRows } = await db.from("matches").select("jobs(title, company, location, url)").eq("user_id", r.user_id).neq("status", "dismissed").order("created_at", { ascending: false }).limit(5);
  const past = ((pastRows ?? []) as unknown as { jobs: { title: string; company: string; location: string | null; url: string } | null }[]).flatMap((m) => (m.jobs ? [m.jobs] : []));
  console.log(`user ${r.user_id.slice(0, 8)}: ${fresh.length} new${fresh.length ? "" : nearby.length ? `, 0 exact (sending ${nearby.length} nearby)` : " (sending the 'nothing new today' email)"}`);
  if (dry || !configured || !r.email) continue; // not recorded, so they are sent once email works

  const unsub = unsubscribeUrl(SITE, r.user_id);
  const label = r.titles.slice(0, 2).join(" / ") || "matching";
  const mail = shown.length
    ? digestEmail({ name: r.name, jobs: fresh, nearby, siteUrl: SITE, unsubscribe: unsub, searchLabel: label, skillsHint: !r.tech_stack?.length, past })
    : quietEmail({ name: r.name, siteUrl: SITE, unsubscribe: unsub, searchLabel: label, past });
  const logId = newEmailId();
  try {
    await sendEmail({ to: r.email, ...mail, html: withOpenPixel(mail.html, SITE, logId), unsubscribeUrl: unsub });
    await logEmail(db, { id: logId, userId: r.user_id, kind: shown.length ? "digest" : "quiet", status: "sent", jobs: shown.length });
  } catch (e) {
    failed++;
    await logEmail(db, { id: logId, userId: r.user_id, kind: shown.length ? "digest" : "quiet", status: "failed", error: (e as Error).message, jobs: shown.length });
    console.error(`email failed for ${r.user_id.slice(0, 8)}:`, (e as Error).message);
    if (isLimit(e)) { console.error("Email provider limit reached: stopping this run, will retry next run."); break; }
    continue; // not recorded, so the next run tries again
  }
  if (shown.length) {
    await db.from("jobs").upsert(
      shown.map((j) => ({ id: j.id, source: j.source, company: j.company, title: j.title, location: j.location, url: j.url, remote: j.remote, tags: j.tags ?? [], min_years: j.minYears ?? null, posted_at: j.postedAt ? new Date(j.postedAt).toISOString() : null })),
      { onConflict: "id" },
    );
    await db.from("matches").upsert(shown.map((j) => ({ user_id: r.user_id, job_id: j.id, notified_at: new Date().toISOString() })), { onConflict: "user_id,job_id", ignoreDuplicates: true });
  }
  await db.from("preferences").update({ last_digest_on: today }).eq("user_id", r.user_id);
  sent++;
  await sleep(600); // stay under the email provider's rate limit
}

if (!dry) {
  const cutoff = new Date(Date.now() - 60 * 86_400_000).toISOString();
  await db.from("jobs").delete().lt("first_seen", cutoff); // matches cascade
  await db.from("email_log").delete().lt("created_at", new Date(Date.now() - 90 * 86_400_000).toISOString()); // keep the log small
}
console.log(`done: ${sent} emails sent, ${failed} failed`);
return { sent, failed, due: rows.length };
}
