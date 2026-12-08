import { createAdminClient } from "@/lib/supabase/admin";
import { SOURCES } from "@/lib/sources";

const IST = 5.5 * 3_600_000;
const istDay = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);

export interface Day { day: string; a: number; b: number }
export interface UserRow {
  name: string; email: string; joined: number; lastSignIn: number | null; onboarded: boolean; jobs: number;
  last: { at: string; kind: string; status: string; opened: boolean } | null;
}
export interface Stats {
  generatedAt: string;
  otp: { requestedToday: number; loginsToday: number; signupsToday: number };
  userList: UserRow[];
  users: { total: number; verified: number; last7: number; last30: number; onboarded: number; withTitles: number; emailOn: number; premium: number; signupsByDay: Day[] };
  jobs: { total: number; bySource: { name: string; n: number }[] };
  matches: { total: number; sentToday: number; saved: number; applied: number; hidden: number };
  emailError?: string;
  email: null | {
    todaySent: number; todayFailed: number; failed24h: number;
    jobToday: number; jobOpenedToday: number; jobSent7: number; jobOpened7: number; jobOpenRate7: number | null; jobFailedToday: number;
    sent7: number; failed7: number; opened7: number; openRate7: number | null;
    byKind: { kind: string; sent: number; failed: number; opened: number }[];
    byDay: Day[]; recentFailures: { at: string; kind: string; error: string }[]; usersEmailed: number;
  };
}

/** Everything the admin dashboard shows. Server only: reads with the service role. */
export async function loadStats(): Promise<Stats> {
  const db = createAdminClient();
  const now = Date.now();
  const todayStart = Date.parse(`${istDay(now)}T00:00:00Z`) - IST;
  const count = async (table: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = db.from(table).select("*", { count: "exact", head: true });
    if (f) q = f(q);
    const { count: c } = await q;
    return c ?? 0;
  };
  async function all<T>(table: string, select: string): Promise<T[]> {
    const out: T[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(table).select(select).range(from, from + 999);
      if (error) throw error;
      out.push(...((data ?? []) as T[]));
      if (!data || data.length < 1000) return out;
    }
  }

  const authUsers: { id: string; email: string; created: number; verified: boolean; signIn: number | null; codeAt: number | null }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) {
      const ts = [u.recovery_sent_at, u.confirmation_sent_at].filter(Boolean).map((x) => new Date(x as string).getTime());
      authUsers.push({ id: u.id, email: u.email ?? "", created: new Date(u.created_at).getTime(), verified: !!u.email_confirmed_at || !!u.last_sign_in_at,
        signIn: u.last_sign_in_at ? new Date(u.last_sign_in_at).getTime() : null, codeAt: ts.length ? Math.max(...ts) : null });
    }
    if (data.users.length < 1000) break;
  }
  const [profiles, prefs] = await Promise.all([
    all<{ id: string; full_name: string | null; onboarded: boolean | null; plan: string | null }>("profiles", "id, full_name, onboarded, plan"),
    all<{ titles: string[] | null; email_digest: boolean; active: boolean }>("preferences", "titles, email_digest, active"),
  ]);

  const days14 = Array.from({ length: 14 }, (_, i) => istDay(now - (13 - i) * 86_400_000));
  const signups = new Map(days14.map((d) => [d, 0]));
  for (const u of authUsers) { const d = istDay(u.created); if (signups.has(d)) signups.set(d, signups.get(d)! + 1); }

  const [jobsTotal, matchesTotal, sentToday, saved, applied, hidden, ...bySource] = await Promise.all([
    count("jobs"), count("matches"), count("matches", (q) => q.gte("notified_at", new Date(todayStart).toISOString())),
    count("matches", (q) => q.eq("status", "saved")), count("matches", (q) => q.eq("status", "applied")), count("matches", (q) => q.eq("status", "dismissed")),
    ...SOURCES.filter((s) => s.live).map((s) => count("jobs", (q) => q.eq("source", s.id))),
  ]);

  // Email log (needs migration 007). If the table is not there yet, the dashboard says so instead of failing.
  let email: Stats["email"] = null;
  type LogRow = { user_id: string | null; kind: string; status: string; error: string | null; created_at: string; opened_at: string | null };
  const since = new Date(now - 90 * 86_400_000).toISOString();
  const allLogs: LogRow[] = [];
  let logErr: { code?: string; message: string } | null = null;
  for (let from = 0; ; from += 1000) { // the API returns at most 1000 rows per request
    const { data, error } = await db.from("email_log").select("user_id, kind, status, error, created_at, opened_at").gte("created_at", since).order("created_at", { ascending: false }).range(from, from + 999);
    if (error) { logErr = error; break; }
    allLogs.push(...(data as LogRow[]));
    if (data.length < 1000) break;
  }
  const lastByUser = new Map<string, LogRow>(); // newest first, so the first one seen is the latest
  for (const r of allLogs) if (r.user_id && !lastByUser.has(r.user_id)) lastByUser.set(r.user_id, r);
  if (!logErr) {
    const rows = allLogs.filter((r) => Date.parse(r.created_at) >= now - 14 * 86_400_000);
    const t = (r: { created_at: string }) => Date.parse(r.created_at);
    const sentRows = rows.filter((r) => r.status === "sent");
    const failRows = rows.filter((r) => r.status === "failed");
    const w7 = now - 7 * 86_400_000;
    const sent7 = sentRows.filter((r) => t(r) >= w7);
    const opened7 = sent7.filter((r) => r.opened_at).length;
    const byDay = new Map(days14.map((d) => [d, { a: 0, b: 0 }]));
    for (const r of rows) { const e = byDay.get(istDay(t(r))); if (e) { if (r.status === "sent") e.a++; else e.b++; } }
    const JOB = ["digest", "first", "quiet"];
    const jobSent = sentRows.filter((r) => JOB.includes(r.kind));
    const jobToday = jobSent.filter((r) => t(r) >= todayStart);
    const job7 = jobSent.filter((r) => t(r) >= w7);
    email = {
      jobToday: jobToday.length, jobOpenedToday: jobToday.filter((r) => r.opened_at).length,
      jobSent7: job7.length, jobOpened7: job7.filter((r) => r.opened_at).length,
      jobOpenRate7: job7.length ? job7.filter((r) => r.opened_at).length / job7.length : null,
      jobFailedToday: failRows.filter((r) => JOB.includes(r.kind) && t(r) >= todayStart).length,
      todaySent: sentRows.filter((r) => t(r) >= todayStart).length,
      todayFailed: failRows.filter((r) => t(r) >= todayStart).length,
      failed24h: failRows.filter((r) => t(r) >= now - 86_400_000).length,
      sent7: sent7.length, failed7: failRows.filter((r) => t(r) >= w7).length, opened7,
      openRate7: sent7.length ? opened7 / sent7.length : null,
      byKind: ["digest", "first", "quiet", "setup"].map((kind) => {
        const s = sent7.filter((r) => r.kind === kind);
        return { kind, sent: s.length, failed: failRows.filter((r) => r.kind === kind && t(r) >= w7).length, opened: s.filter((r) => r.opened_at).length };
      }),
      byDay: days14.map((day) => ({ day, ...byDay.get(day)! })),
      recentFailures: failRows.slice(0, 10).map((r) => ({ at: r.created_at, kind: r.kind, error: r.error ?? "unknown" })),
      usersEmailed: new Set(sentRows.map((r) => r.user_id).filter(Boolean)).size,
    };
  }

  // Jobs each person sees on their dashboard: everything not hidden, capped at the 100 the dashboard loads.
  const jobsBy = new Map<string, number>();
  for (const m of await all<{ user_id: string; status: string }>("matches", "user_id, status").catch(() => [])) if (m.status !== "dismissed") jobsBy.set(m.user_id, (jobsBy.get(m.user_id) ?? 0) + 1);
  const prof = new Map(profiles.map((p) => [p.id, p]));
  const userList: UserRow[] = authUsers.map((u) => {
    const p = prof.get(u.id), l = lastByUser.get(u.id);
    return { name: (p?.full_name ?? "").trim(), email: u.email, joined: u.created, lastSignIn: u.signIn, onboarded: !!p?.onboarded, jobs: Math.min(100, jobsBy.get(u.id) ?? 0),
      last: l ? { at: l.created_at, kind: l.kind, status: l.status, opened: !!l.opened_at } : null };
  }).sort((a, b) => b.joined - a.joined);

  return {
    userList,
    otp: {
      requestedToday: authUsers.filter((u) => (u.codeAt ?? 0) >= todayStart).length,
      loginsToday: authUsers.filter((u) => (u.signIn ?? 0) >= todayStart).length,
      signupsToday: authUsers.filter((u) => u.created >= todayStart).length,
    },
    emailError: logErr ? `${logErr.code ?? ""} ${logErr.message}`.trim() : undefined,
    generatedAt: new Date().toISOString(),
    users: {
      total: authUsers.length, verified: authUsers.filter((u) => u.verified).length,
      last7: authUsers.filter((u) => u.created >= now - 7 * 86_400_000).length, last30: authUsers.filter((u) => u.created >= now - 30 * 86_400_000).length,
      onboarded: profiles.filter((p) => p.onboarded).length, premium: profiles.filter((p) => p.plan === "premium").length,
      withTitles: prefs.filter((p) => (p.titles ?? []).length > 0).length,
      emailOn: prefs.filter((p) => p.email_digest && p.active && (p.titles ?? []).length > 0).length,
      signupsByDay: days14.map((day) => ({ day, a: signups.get(day) ?? 0, b: 0 })),
    },
    jobs: { total: jobsTotal, bySource: SOURCES.filter((s) => s.live).map((s, i) => ({ name: s.name, n: bySource[i] })).sort((a, b) => b.n - a.n) },
    matches: { total: matchesTotal, sentToday, saved, applied, hidden },
    email,
  };
}
