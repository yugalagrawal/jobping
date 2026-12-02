import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MatchCard, type MatchRow } from "@/components/MatchCard";
import { AddToHomeScreen } from "@/components/AddToHomeScreen";
import { PortalSearch } from "@/components/PortalSearch";
import { SearchNow } from "@/components/SearchNow";
import { getAppContext } from "@/lib/app-data";
import { getDemoMatches } from "@/lib/demo";
import { DELIVERY_LABEL } from "@/lib/delivery";
import { isFresh } from "@/lib/time";

export const metadata: Metadata = { title: "Your jobs" };


function Pill({ href, children, tone = "plain" }: { href: string; children: React.ReactNode; tone?: "plain" | "good" | "brand" }) {
  const tones = { plain: "border-line bg-surface text-ink-2", good: "border-ok/30 bg-ok-soft text-ok", brand: "border-brand/30 bg-brand-soft text-brand" };
  return <Link href={href} className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-brand/50 ${tones[tone]}`}>{children}</Link>;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ tab?: string; sort?: string }> }) {
  const { tab, sort } = await searchParams;
  const ctx = await getAppContext();
  if (!ctx.onboarded) redirect("/onboarding");
  if (ctx.prefs.titles.length === 0) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <h1 className="text-2xl font-bold">Tell us what you&apos;re looking for</h1>
        <p className="mt-2 text-ink-2">Add a job title and we&apos;ll start finding jobs for you.</p>
        <Link href="/settings" className="btn btn-primary mt-6">Set up my search</Link>
      </div>
    );
  }

  let all: MatchRow[];
  if (ctx.demo) {
    all = (await getDemoMatches()).rows;
  } else {
    const { data } = await ctx.supabase
      .from("matches")
      .select("job_id, status, created_at, jobs(title, company, location, url, source, remote, posted_at, tags, min_years)")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    all = ((data ?? []) as unknown as MatchRow[]).filter((m) => m.jobs);
  }

  const hidden = all.filter((m) => m.status === "dismissed");
  all = all.filter((m) => m.status !== "dismissed");
  const saved = all.filter((m) => m.status === "saved");
  const newToday = all.filter((m) => m.status === "new" && isFresh(m.created_at)).length;
  const showSaved = tab === "saved";
  const showHidden = tab === "hidden";
  const oldestFirst = sort === "oldest";
  const base = showHidden ? hidden : showSaved ? saved : all;
  // Newest received first by default; "oldest" flips it.
  const list = [...base].sort((a, b) => (Date.parse(b.created_at) - Date.parse(a.created_at)) * (oldestFirst ? -1 : 1));
  const qs = (o: { tab?: string; sort?: string }) => { const q = new URLSearchParams(); if (o.tab) q.set("tab", o.tab); if (o.sort) q.set("sort", o.sort); const t = q.toString(); return `/dashboard${t ? `?${t}` : ""}`; };
  const first = ctx.profile.full_name.trim().split(/\s+/)[0];
  const where = [...ctx.prefs.work_modes.includes("remote") ? ["Remote"] : [], ...ctx.prefs.locations].slice(0, 3).join(", ");

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{first ? `Hi ${first} 👋` : "Your jobs"}</h1>
          <p className="mt-1.5 text-[15px] text-ink-2 sm:text-base">
            Jobs for <b className="text-ink">{ctx.prefs.titles.slice(0, 2).join(", ")}{ctx.prefs.titles.length > 2 ? ` +${ctx.prefs.titles.length - 2}` : ""}</b>
            {where && <> · {where}</>}
          </p>
        </div>
        <SearchNow primary={all.length === 0} />
      </div>

      {/* Quick status */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        <Pill href="/dashboard" tone={newToday ? "good" : "plain"}>✨ {newToday} new today</Pill>
        <Pill href="/dashboard?tab=saved">🔖 {saved.length} saved</Pill>
        <Pill href="/settings" tone="brand">{ctx.prefs.email_digest ? `📬 Email daily at ${DELIVERY_LABEL}` : "📪 Email is off · Turn on"}</Pill>
        <Pill href="/settings">⚙️ Edit search</Pill>
      </div>

      {/* After the first results: offer the home-screen shortcut (phones only) */}
      {all.length > 0 && <AddToHomeScreen />}

      {/* The big portals, one tap, with your search ready */}
      <PortalSearch titles={ctx.prefs.titles} cities={ctx.prefs.locations} />

      {/* Our matches */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">Your matches</h2>
          <div className="inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 text-sm font-semibold" role="tablist">
            {([["All", all.length, undefined, !showSaved && !showHidden], ["Saved", saved.length, "saved", showSaved], ["Not for me", hidden.length, "hidden", showHidden]] as const).map(([label, n, t, on]) => (
              <Link key={label} role="tab" aria-selected={on} href={qs({ tab: t, sort: oldestFirst ? "oldest" : undefined })} className={`whitespace-nowrap rounded-full px-3.5 py-1.5 transition-colors sm:px-4 ${on ? "bg-brand text-brand-ink" : "text-ink-2 hover:text-ink"}`}>{label} {n}</Link>
            ))}
          </div>
        </div>
        {base.length > 1 && (
          <div className="-mt-1 mb-3 flex items-center gap-2 text-sm">
            <span className="text-ink-2">Date received:</span>
            {([["Newest", false], ["Oldest", true]] as const).map(([label, old]) => (
              <Link key={label} href={qs({ tab: showSaved ? "saved" : showHidden ? "hidden" : undefined, sort: old ? "oldest" : undefined })} aria-current={oldestFirst === old} className={`rounded-full border px-3 py-1 font-semibold transition-colors ${oldestFirst === old ? "border-brand/40 bg-brand-soft text-brand" : "border-line bg-surface text-ink-2 hover:text-ink"}`}>{label}</Link>
            ))}
          </div>
        )}

        {list.length ? (
          <div className="space-y-3.5">{list.map((m, i) => <MatchCard key={m.job_id} m={m} userId={ctx.userId} index={i} inHiddenTab={showHidden} />)}</div>
        ) : (
          <div className="rounded-3xl border border-dashed border-line bg-surface px-6 py-12 text-center">
            <p className="text-4xl">{showHidden ? "🙈" : showSaved ? "🔖" : "🔎"}</p>
            <p className="mt-3 text-lg font-bold">{showHidden ? "Nothing hidden" : showSaved ? "Nothing saved yet" : "No matches yet"}</p>
            <p className="mx-auto mt-1.5 max-w-sm text-ink-2">
              {showHidden
                ? "Jobs you tap “Not for me” on move here. You can bring them back any time."
                : showSaved
                ? "Tap the bookmark on any job to keep it here for later."
                : `We'll email new jobs at ${DELIVERY_LABEL}. Want some now? Tap “Find new jobs” above, or try the portals.`}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
