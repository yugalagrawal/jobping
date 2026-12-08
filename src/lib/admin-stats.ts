import { createAdminClient } from "@/lib/supabase/admin";
import { SOURCES } from "@/lib/sources";

const IST = 5.5 * 3_600_000;
const istDay = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);

export interface Day { day: string; a: number; b: number }
export interface Stats {
  generatedAt: string;
  users: { total: number; verified: number; last7: number; last30: number; onboarded: number; withTitles: number; emailOn: number; premium: number; signupsByDay: Day[] };
  jobs: { total: number; bySource: { name: string; n: number }[] };
  matches: { total: number; sentToday: number; saved: number; applied: number; hidden: number };
  emailError?: string;
  email: null | {
    todaySent: number; todayFailed: number; failed24h: number;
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

  const authUsers: { created: number; verified: boolean }[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    for (const u of data.users) authUsers.push({ created: new Date(u.created_at).getTime(), verified: !!u.email_confirmed_at || !!u.last_sign_in_at });
    if (data.users.length < 1000) break;
  }
  const [profiles, prefs] = await Promise.all([
    all<{ onboarded: boolean | null; plan: string | null }>("profiles", "onboarded, plan"),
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
  const since = new Date(now - 14 * 86_400_000).toISOString();
  const { data: logs, error: logErr } = await db.from("email_log").select("user_id, kind, status, error, created_at, opened_at").gte("created_at", since).order("created_at", { ascending: false }).limit(5000);
  if (!logErr) {
    const rows = (logs ?? []) as { user_id: string | null; kind: string; status: string; error: string | null; created_at: string; opened_at: string | null }[];
    const t = (r: { created_at: string }) => Date.parse(r.created_at);
    const sentRows = rows.filter((r) => r.status === "sent");
    const failRows = rows.filter((r) => r.status === "failed");
    const w7 = now - 7 * 86_400_000;
    const sent7 = sentRows.filter((r) => t(r) >= w7);
    const opened7 = sent7.filter((r) => r.opened_at).length;
    const byDay = new Map(days14.map((d) => [d, { a: 0, b: 0 }]));
    for (const r of rows) { const e = byDay.get(istDay(t(r))); if (e) { if (r.status === "sent") e.a++; else e.b++; } }
    email = {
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

  return {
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
