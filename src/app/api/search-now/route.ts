import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchAll } from "@/lib/jobs/fetchers";
import { jobMatches, rankJobs, type Prefs } from "@/lib/jobs/match";
import { FREE_SOURCE_IDS } from "@/lib/sources";
import { getDemoMatches, isDemoSession } from "@/lib/demo";

export const maxDuration = 60;
const COOLDOWN_MS = 60 * 60_000; // one instant search per hour
const LIMIT = { free: 10, premium: 30 } as const;

/** Runs the user's search right now so the dashboard is never empty on day one. */
export async function POST() {
  if (await isDemoSession()) {
    const d = await getDemoMatches();
    return NextResponse.json({ found: d.rows.length, scanned: d.scanned });
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const admin = createAdminClient();
  const uid = data.user.id;
  const [{ data: prefs }, { data: profile }] = await Promise.all([
    admin.from("preferences").select("*").eq("user_id", uid).maybeSingle(),
    admin.from("profiles").select("plan").eq("id", uid).maybeSingle(),
  ]);
  if (!prefs || prefs.titles.length === 0) return NextResponse.json({ error: "Add a job title in Settings first." }, { status: 400 });

  if (prefs.last_search_at && Date.now() - new Date(prefs.last_search_at).getTime() < COOLDOWN_MS) {
    return NextResponse.json({ error: "You searched a moment ago. Try again in a little while." }, { status: 429 });
  }
  await admin.from("preferences").update({ last_search_at: new Date().toISOString() }).eq("user_id", uid);

  const plan = (profile?.plan ?? "free") as "free" | "premium";
  const sources = plan === "premium" ? prefs.sources : (prefs.sources as string[]).filter((s) => FREE_SOURCE_IDS.includes(s));
  const p: Prefs = { ...prefs, sources };

  const { jobs } = await fetchAll(sources);
  const { data: seen } = await admin.from("matches").select("job_id").eq("user_id", uid);
  const seenIds = new Set((seen ?? []).map((m) => m.job_id));
  const fresh = rankJobs(jobs.filter((j) => !seenIds.has(j.id) && jobMatches(j, p)), p).slice(0, LIMIT[plan]);

  if (fresh.length) {
    await admin.from("jobs").upsert(
      fresh.map((j) => ({ id: j.id, source: j.source, company: j.company, title: j.title, location: j.location, url: j.url, remote: j.remote, posted_at: j.postedAt ? new Date(j.postedAt).toISOString() : null })),
      { onConflict: "id" },
    );
    await admin.from("matches").upsert(fresh.map((j) => ({ user_id: uid, job_id: j.id })), { onConflict: "user_id,job_id", ignoreDuplicates: true });
  }
  return NextResponse.json({ found: fresh.length, scanned: jobs.length });
}
