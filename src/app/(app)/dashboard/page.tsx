import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { MatchRow } from "@/components/MatchCard";
import { MatchBoard } from "@/components/MatchBoard";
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

  let rows: MatchRow[];
  if (ctx.demo) {
    rows = (await getDemoMatches()).rows;
  } else {
    const { data } = await ctx.supabase
      .from("matches")
      .select("job_id, status, created_at, jobs(title, company, location, url, source, remote, posted_at, tags, min_years)")
      .eq("user_id", ctx.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    rows = ((data ?? []) as unknown as MatchRow[]).filter((m) => m.jobs);
  }

  const all = rows.filter((m) => m.status !== "dismissed");
  const saved = all.filter((m) => m.status === "saved");
  const newToday = all.filter((m) => m.status === "new" && isFresh(m.created_at)).length;
  const showSaved = tab === "saved";
  const showHidden = tab === "hidden";
  const oldestFirst = sort === "oldest";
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

      {/* Our matches: tabs, sort and list run in the browser so taps are instant */}
      <MatchBoard rows={rows} userId={ctx.userId} initialTab={showHidden ? "hidden" : showSaved ? "saved" : "all"} initialSort={oldestFirst ? "oldest" : "newest"} deliveryLabel={DELIVERY_LABEL} />
    </div>
  );
}
