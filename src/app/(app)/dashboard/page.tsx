import type { Metadata } from "next";
import { Search, Settings2 } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { MatchRow } from "@/components/MatchCard";
import { MatchBoard } from "@/components/MatchBoard";
import { AddToHomeScreen } from "@/components/AddToHomeScreen";
import { PortalSearch } from "@/components/PortalSearch";
import { getAppContext } from "@/lib/app-data";
import { getDemoMatches } from "@/lib/demo";
import { DELIVERY_LABEL } from "@/lib/delivery";
import { isFresh } from "@/lib/time";

export const metadata: Metadata = { title: "Your jobs" };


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
  const newToday = all.filter((m) => m.status === "new" && isFresh(m.created_at)).length;
  const showSaved = tab === "saved";
  const showHidden = tab === "hidden";
  const oldestFirst = sort === "oldest";
  const first = ctx.profile.full_name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{first ? `Hi ${first} 👋` : "Your jobs"}</h1>
          <Link href="/settings" className="btn btn-ghost btn-sm mt-3"><Settings2 size={16} />Edit my Job Alerts Settings</Link>
        </div>
        <Link href="/settings" className={`btn ${all.length === 0 ? "btn-primary" : "btn-ghost"} btn-sm`}><Search size={16} />Find new jobs</Link>
      </div>

      {/* One quiet status line instead of a row of buttons */}
      <p className="text-sm text-ink-2">
        {newToday > 0 && <><b className="text-ok">✨ {newToday} new today</b> · </>}
        <Link href="/settings" className="hover:text-brand hover:underline">{ctx.prefs.email_digest ? `Emailed daily at ${DELIVERY_LABEL}` : "Email is off. Turn it on"}</Link>
      </p>

      {/* After the first results: offer the home-screen shortcut (phones only) */}
      {all.length > 0 && <AddToHomeScreen />}

      {/* Our matches: tabs, sort and list run in the browser so taps are instant */}
      <MatchBoard rows={rows} userId={ctx.userId} initialTab={showHidden ? "hidden" : showSaved ? "saved" : "all"} initialSort={oldestFirst ? "oldest" : "newest"} deliveryLabel={DELIVERY_LABEL} />

      {/* The big portals, one tap, with your search ready: after the matches list */}
      <PortalSearch titles={ctx.prefs.titles} cities={ctx.prefs.locations} />
    </div>
  );
}
