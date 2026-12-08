"use client";
import { useMemo, useState } from "react";
import type { Stats } from "@/lib/admin-stats";

const n = (x: number) => x.toLocaleString("en-IN");
const KIND: Record<string, string> = { digest: "Daily jobs email", first: "First results email", quiet: "Nothing-new email", setup: "Finish-setup reminder" };
const when = (v: number | string) => new Date(v).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

function Tile({ label, value, sub, onClick, open }: { label: string; value: string; sub?: string; onClick?: () => void; open?: boolean }) {
  const cls = "rounded-2xl border bg-surface p-4 text-left " + (onClick ? "cursor-pointer transition hover:border-brand " + (open ? "border-brand ring-2 ring-brand/20" : "border-line") : "border-line");
  const body = (
    <>
      <p className="text-sm font-semibold text-ink-2">{label}{onClick && <span className="ml-1 text-ink-3">{open ? "▴" : "▾"}</span>}</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-3">{sub}</p>}
    </>
  );
  return onClick ? <button type="button" className={cls} onClick={onClick} aria-expanded={open}>{body}</button> : <div className={cls}>{body}</div>;
}

/** Section 1: user numbers. Tap "Total users" to see everyone. */
export function AdminUsers({ s }: { s: Stats }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? s.userList.filter((u) => u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t)) : s.userList;
  }, [q, s.userList]);
  const u = s.users;
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-extrabold tracking-tight">Users</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="Total users" value={n(u.total)} sub={`${n(u.verified)} verified · tap to see all`} onClick={() => setOpen((o) => !o)} open={open} />
        <Tile label="New this week" value={n(u.last7)} sub={`${n(s.otp.signupsToday)} today · ${n(u.last30)} in 30 days`} />
        <Tile label="Finished setup" value={n(u.onboarded)} sub={u.total ? `${Math.round((u.onboarded / u.total) * 100)}% of users` : undefined} />
        <Tile label="Getting the daily email" value={n(u.emailOn)} sub={`${n(u.premium)} premium`} />
      </div>

      {open && (
        <div className="rounded-3xl border border-line bg-surface p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-extrabold">All users · {n(list.length)}{q && ` of ${n(u.total)}`}</p>
            <input className="input !h-10 max-w-xs" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="max-h-[32rem] overflow-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="sticky top-0 bg-surface text-left text-ink-3">
                <tr><th className="pb-2 pr-3 font-semibold">Name</th><th className="pb-2 pr-3 font-semibold">Email</th><th className="pb-2 pr-3 font-semibold">First landed</th><th className="pb-2 pr-3 font-semibold">Last email we sent</th><th className="pb-2 text-right font-semibold">Jobs in dashboard</th></tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.email + r.joined} className="border-t border-line align-top">
                    <td className="py-2 pr-3 font-semibold">{r.name || <span className="font-normal text-ink-3">–</span>}</td>
                    <td className="break-all py-2 pr-3">{r.email}</td>
                    <td className="whitespace-nowrap py-2 pr-3 text-ink-2">{when(r.joined)}</td>
                    <td className="py-2">
                      {r.last ? (
                        <>
                          <span className="whitespace-nowrap text-ink-2">{when(r.last.at)}</span>
                          <br /><span className="text-ink-3">{KIND[r.last.kind] ?? r.last.kind}</span>
                          {r.last.status === "failed" ? <span className="ml-1.5 font-bold text-bad">failed</span> : r.last.opened ? <span className="ml-1.5 font-semibold text-ok">opened</span> : <span className="ml-1.5 text-ink-3">not opened</span>}
                        </>
                      ) : <span className="text-ink-3">None yet</span>}
                    </td>
                    <td className="py-2 text-right font-semibold tabular-nums">{n(r.jobs)}</td>
                  </tr>
                ))}
                {list.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-ink-3">No one matches that.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-ink-3">&ldquo;First landed&rdquo; is when they first signed up. Email history starts from when tracking went live; older emails show as &ldquo;None yet&rdquo;. Times are India time.</p>
        </div>
      )}
    </section>
  );
}
