import { AdminLogout } from "@/components/AdminLogout";
import { AdminUsers } from "@/components/AdminUsers";
import type { Day, Stats } from "@/lib/admin-stats";

const n = (x: number) => x.toLocaleString("en-IN");
const pct = (x: number | null) => (x == null ? "–" : `${Math.round(x * 100)}%`);
const KIND: Record<string, string> = { digest: "Daily email with jobs", first: "First results (after setup)", quiet: "Nothing new today", setup: "Finish-setup reminder" };

function Tile({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "bad" | "ok" }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-sm font-semibold text-ink-2">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold tabular-nums tracking-tight ${tone === "bad" ? "text-bad" : tone === "ok" ? "text-ok" : ""}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-3">{sub}</p>}
    </div>
  );
}

function Bars({ data, aLabel, bLabel }: { data: Day[]; aLabel: string; bLabel?: string }) {
  const max = Math.max(1, ...data.map((d) => d.a + d.b));
  return (
    <div>
      <div className="flex h-32 items-end gap-1.5">
        {data.map((d) => (
          <div key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${d.a} ${aLabel}${bLabel ? `, ${d.b} ${bLabel}` : ""}`}>
            {d.b > 0 && <div className="w-full rounded-t bg-bad" style={{ height: `${(d.b / max) * 100}%` }} />}
            <div className={`w-full bg-brand ${d.b > 0 ? "" : "rounded-t"}`} style={{ height: `${(d.a / max) * 100}%`, minHeight: d.a ? 2 : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 text-[10px] text-ink-3">{data.map((d) => <span key={d.day} className="flex-1 text-center">{d.day.slice(8)}</span>)}</div>
      <p className="mt-2 text-xs text-ink-3"><span className="mr-1 inline-block h-2 w-2 rounded-sm bg-brand" />{aLabel}{bLabel && <><span className="ml-3 mr-1 inline-block h-2 w-2 rounded-sm bg-bad" />{bLabel}</>}. Last 14 days, India time.</p>
    </div>
  );
}

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6"><h2 className="mb-4 text-lg font-extrabold tracking-tight">{title}</h2>{children}</section>
);

export function AdminView({ s }: { s: Stats }) {
  const e = s.email;
  const funnel: [string, number][] = [["Signed up", s.users.total], ["Verified their email", s.users.verified], ["Finished setup", s.users.onboarded], ["Picked a job title", s.users.withTitles], ["Daily email on", s.users.emailOn], ...(e ? [["Received at least one email (14 days)", e.usersEmailed] as [string, number]] : [])];
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold tracking-tight">Admin dashboard</h1><p className="text-sm text-ink-2">Updated {new Date(s.generatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST. Reload for fresh numbers.</p></div>
        <AdminLogout />
      </div>

      {e && e.failed24h > 0 && (
        <div role="alert" className="rounded-2xl border border-bad/40 bg-bad/10 p-4">
          <p className="font-extrabold text-bad">⚠️ {e.failed24h} email{e.failed24h === 1 ? "" : "s"} failed to send in the last 24 hours</p>
          <p className="mt-0.5 text-sm text-ink-2">Latest reason: {e.recentFailures[0]?.error}. Details are in the failures list below.</p>
        </div>
      )}
      {!e && (
        <div className="rounded-2xl border border-warn/40 bg-warn-soft p-4 text-sm">
          <p className="font-extrabold">Email tracking is not set up yet</p>
          <p className="mt-0.5 text-ink-2">Run <code>supabase/migrations/007_email_log.sql</code> once in the Supabase SQL editor. After that, email sends, failures and opens show up here.</p>
          {s.emailError && <p className="mt-1 text-xs text-ink-2">Database said: {s.emailError}</p>}
        </div>
      )}

      <AdminUsers s={s} />

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold tracking-tight">Emails &amp; login codes · today</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile label="Login codes requested" value={n(s.otp.requestedToday)} sub={`${n(s.otp.loginsToday)} signed in today`} />
          <Tile label="Job emails sent" value={e ? n(e.jobToday) : "–"} sub={e ? `${n(s.matches.sentToday)} jobs inside them` : undefined} />
          <Tile label="Failed emails" value={e ? n(e.todayFailed) : "–"} sub={e ? `${n(e.failed7)} in 7 days` : undefined} tone={e && e.todayFailed ? "bad" : "ok"} />
          <Tile label="Job email open rate" value={pct(e?.jobOpenRate7 ?? null)} sub={e ? `${n(e.jobOpened7)} of ${n(e.jobSent7)} opened · last 7 days` : undefined} />
        </div>
        <p className="text-xs text-ink-3">Login codes: Supabase keeps no send log, so this counts people whose latest code was requested today (one per person). Job emails are the daily, first-results and nothing-new emails; setup reminders are counted separately below. Open rate only counts job emails, never login codes.</p>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="New sign-ups"><Bars data={s.users.signupsByDay} aLabel="sign-ups" /></Card>
        {e ? <Card title="Emails per day"><Bars data={e.byDay} aLabel="sent" bLabel="failed" /></Card> : <Card title="Jobs we sent"><p className="text-3xl font-extrabold tabular-nums">{n(s.matches.total)}</p><p className="mt-1 text-sm text-ink-2">{n(s.matches.saved)} saved · {n(s.matches.applied)} applied · {n(s.matches.hidden)} hidden by users</p></Card>}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Where users drop off">
          <ul className="space-y-3">
            {funnel.map(([label, v]) => (
              <li key={label}>
                <div className="flex justify-between text-sm"><span className="font-semibold">{label}</span><span className="tabular-nums text-ink-2">{n(v)}</span></div>
                <div className="mt-1 h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-brand" style={{ width: `${s.users.total ? Math.min(100, (v / s.users.total) * 100) : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        {e ? (
          <Card title="By email type (7 days)">
            <table className="w-full text-sm"><thead><tr className="text-left text-ink-3"><th className="pb-2 font-semibold">Email</th><th className="pb-2 text-right font-semibold">Sent</th><th className="pb-2 text-right font-semibold">Opened</th><th className="pb-2 text-right font-semibold">Failed</th></tr></thead>
              <tbody>{e.byKind.map((k) => (
                <tr key={k.kind} className="border-t border-line"><td className="py-2">{KIND[k.kind]}</td><td className="py-2 text-right tabular-nums">{n(k.sent)}</td><td className="py-2 text-right tabular-nums">{k.sent ? pct(k.opened / k.sent) : "–"}</td><td className={`py-2 text-right tabular-nums ${k.failed ? "font-bold text-bad" : ""}`}>{n(k.failed)}</td></tr>
              ))}</tbody></table>
            <p className="mt-3 text-xs text-ink-3">Opens are counted when the email&apos;s tiny image loads. Mail apps that block images, or pre-load them (like Apple Mail), make this number rougher than it looks.</p>
          </Card>
        ) : null}
      </div>

      {e && (
        <Card title="Recent email failures">
          {e.recentFailures.length === 0 ? <p className="text-sm text-ink-2">No failures in the last 14 days. 🎉</p> : (
            <ul className="divide-y divide-line text-sm">{e.recentFailures.map((f, i) => (
              <li key={i} className="py-2.5"><p className="font-semibold">{KIND[f.kind]} <span className="font-normal text-ink-3">· {new Date(f.at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })}</span></p><p className="break-words text-ink-2">{f.error}</p></li>
            ))}</ul>
          )}
        </Card>
      )}

      <Card title={`Jobs in the database · ${n(s.jobs.total)}`}>
        <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">{s.jobs.bySource.map((j) => <li key={j.name} className="flex justify-between border-b border-line py-1.5 text-sm"><span>{j.name}</span><span className="tabular-nums text-ink-2">{n(j.n)}</span></li>)}</ul>
        <p className="mt-3 text-xs text-ink-3">Jobs sent to at least one person in the last 60 days. Older ones are deleted automatically.</p>
      </Card>
    </div>
  );
}

