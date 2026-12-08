"use client";
import { useMemo, useState } from "react";
import { MatchCard, type MatchRow } from "@/components/MatchCard";

type Tab = "all" | "saved" | "hidden";

/** Tabs, sort and the job list, all handled in the browser so every tap is instant. */
export function MatchBoard({ rows, userId, initialTab, initialSort, deliveryLabel }: { rows: MatchRow[]; userId: string; initialTab: Tab; initialSort: "newest" | "oldest"; deliveryLabel: string }) {
  const [status, setStatus] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.job_id, r.status])));
  const [tab, setTab] = useState<Tab>(initialTab);
  const [sort, setSort] = useState(initialSort);

  const lists = useMemo(() => {
    const st = (r: MatchRow) => status[r.job_id] ?? r.status;
    return { all: rows.filter((r) => st(r) !== "dismissed"), saved: rows.filter((r) => st(r) === "saved"), hidden: rows.filter((r) => st(r) === "dismissed") };
  }, [rows, status]);

  const base = lists[tab];
  const list = useMemo(() => [...base].sort((a, b) => (Date.parse(b.created_at) - Date.parse(a.created_at)) * (sort === "oldest" ? -1 : 1)), [base, sort]);

  const url = (t: Tab, s: string) => { const q = new URLSearchParams(); if (t !== "all") q.set("tab", t); if (s === "oldest") q.set("sort", "oldest"); const x = q.toString(); return `/dashboard${x ? `?${x}` : ""}`; };
  const go = (t: Tab, s: "newest" | "oldest") => { setTab(t); setSort(s); try { window.history.replaceState(null, "", url(t, s)); } catch { /* ignore */ } };

  const tabs: [string, number, Tab][] = [["All", lists.all.length, "all"], ["Saved", lists.saved.length, "saved"], ["Not for me", lists.hidden.length, "hidden"]];
  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">Your matches</h2>
        <div className="inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 text-sm font-semibold" role="tablist">
          {tabs.map(([label, n, t]) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => go(t, sort)} className={`whitespace-nowrap rounded-full px-3.5 py-1.5 transition-colors sm:px-4 ${tab === t ? "bg-brand text-brand-ink" : "text-ink-2 hover:text-ink"}`}>{label} {n}</button>
          ))}
        </div>
      </div>
      {list.length ? (
        <div className="space-y-3.5">
          {list.map((m, i) => (
            <MatchCard key={m.job_id} m={m} status={status[m.job_id] ?? m.status} onStatus={(s) => setStatus((p) => ({ ...p, [m.job_id]: s }))} userId={userId} index={i} inHiddenTab={tab === "hidden"} />
          ))}
          <p className="pt-1 text-center text-sm text-ink-2">Jobs expire from your account after 60 days. Every job is also in the emails we sent you, so the links stay with you.</p>
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-line bg-surface px-6 py-12 text-center">
          <p className="text-4xl">{tab === "hidden" ? "🙈" : tab === "saved" ? "🔖" : "🔎"}</p>
          <p className="mt-3 text-lg font-bold">{tab === "hidden" ? "Nothing hidden" : tab === "saved" ? "Nothing saved yet" : "No matches yet"}</p>
          <p className="mx-auto mt-1.5 max-w-sm text-ink-2">
            {tab === "hidden"
              ? "Jobs you tap “Not for me” on move here. You can bring them back any time."
              : tab === "saved"
              ? "Tap the bookmark on any job to keep it here for later."
              : `We'll email new jobs at ${deliveryLabel}. Want some now? Tap “Find new jobs” above, or try the portals below.`}
          </p>
        </div>
      )}
    </section>
  );
}
