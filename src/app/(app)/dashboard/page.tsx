import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BellRing, ExternalLink, Mail, SlidersHorizontal } from "lucide-react";
import { MatchCard, type MatchRow } from "@/components/MatchCard";
import { SearchNow } from "@/components/SearchNow";
import { getAppContext } from "@/lib/app-data";
import { getDemoMatches } from "@/lib/demo";
import { portalSearchLinks } from "@/lib/sources";

export const metadata: Metadata = { title: "Your matches" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ welcome?: string; tab?: string }> }) {
  const { welcome, tab } = await searchParams;
  const ctx = await getAppContext();
  if (!ctx.onboarded) redirect("/onboarding");
  if (ctx.prefs.titles.length === 0) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <h1 className="text-2xl font-bold">Set up your search</h1>
        <p className="mt-2 text-ink-2">Tell us what jobs you want and we&apos;ll start finding them.</p>
        <Link href="/onboarding" className="btn btn-primary mt-6">Set preferences</Link>
      </div>
    );
  }

  let matches: MatchRow[];
  if (ctx.demo) {
    const d = await getDemoMatches();
    matches = tab === "saved" ? d.rows.filter((m) => m.status === "saved") : d.rows;
  } else {
    let q = ctx.supabase
      .from("matches")
      .select("job_id, status, created_at, jobs(title, company, location, url, source, remote, posted_at)")
      .eq("user_id", ctx.userId)
      .neq("status", "dismissed")
      .order("created_at", { ascending: false })
      .limit(100);
    if (tab === "saved") q = q.eq("status", "saved");
    const { data } = await q;
    matches = ((data ?? []) as unknown as MatchRow[]).filter((m) => m.jobs);
  }

  const links = portalSearchLinks(ctx.prefs.titles[0], ctx.prefs.locations[0] ?? "India");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{ctx.profile.full_name ? `Hi ${ctx.profile.full_name.split(" ")[0]}, here are your matches` : "Your matches"}</h1>
          <p className="mt-1 text-ink-2">Looking for <b>{ctx.prefs.titles.slice(0, 3).join(", ")}</b>{ctx.prefs.titles.length > 3 && ` +${ctx.prefs.titles.length - 3}`}</p>
        </div>
        <SearchNow primary={matches.length === 0} />
      </div>

      {welcome && matches.length === 0 && (
        <div className="card flex items-start gap-3 p-5" style={{ background: "var(--brand-soft)" }}>
          <BellRing className="mt-0.5 shrink-0 text-brand" size={20} />
          <p className="text-ink">You&apos;re all set. Tap <b>Search now</b> to see matches right away. After that, new ones arrive in your inbox every day.</p>
        </div>
      )}

      <div className="card flex flex-wrap items-center justify-between gap-4 p-5" style={{ borderColor: ctx.prefs.email_digest ? undefined : "var(--brand)" }}>
        <div className="flex items-start gap-3">
          <Mail className="mt-1 shrink-0 text-brand" size={20} />
          <div>
            <p className="font-semibold">{ctx.prefs.email_digest ? `Daily email at ${((ctx.prefs.delivery_hour + 11) % 12) + 1}:00 ${ctx.prefs.delivery_hour < 12 ? "AM" : "PM"} IST` : "Daily email is off"}</p>
            <p className="text-sm text-ink-2">{ctx.prefs.email_digest ? `We send new matches to ${ctx.email}. You never have to open this page.` : "Turn it on to get new matches in your inbox every day."}</p>
          </div>
        </div>
        <Link href="/settings" className="btn btn-ghost btn-sm">{ctx.prefs.email_digest ? "Change time" : "Turn on"}</Link>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Link href="/dashboard" className="chip" data-on={tab !== "saved"}>All</Link>
        <Link href="/dashboard?tab=saved" className="chip" data-on={tab === "saved"}>Saved</Link>
        <Link href="/settings" className="ml-auto inline-flex items-center gap-1.5 text-ink-2 hover:text-ink"><SlidersHorizontal size={15} /> Edit search</Link>
      </div>

      {matches.length ? (
        <div className="space-y-3">{matches.map((m) => <MatchCard key={m.job_id} m={m} userId={ctx.userId} />)}</div>
      ) : (
        <div className="card p-10 text-center">
          <p className="text-lg font-semibold">{tab === "saved" ? "Nothing saved yet" : "No matches yet"}</p>
          <p className="mx-auto mt-2 max-w-md text-ink-2">{tab === "saved" ? "Tap the bookmark on a job to keep it here." : "New jobs that fit your search show up here. If your filters are very specific, try adding another job title or a nearby city."}</p>
        </div>
      )}

      <section className="card p-6">
        <h2 className="font-bold">Also check these portals</h2>
        <p className="mt-1 text-sm text-ink-2">We can&apos;t collect jobs from these sites, but one tap opens them with your search filled in.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {links.map((l) => (
            <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">{l.name} <ExternalLink size={13} /></a>
          ))}
        </div>
      </section>
    </div>
  );
}
