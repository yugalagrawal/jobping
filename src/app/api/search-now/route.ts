import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { searchNow } from "@/lib/search-now";
import { getDemoMatches, isDemoSession } from "@/lib/demo";

export const maxDuration = 60;

/** Runs the user's search right now so they never see an empty page. Body: { email?: boolean } */
export async function POST(req: NextRequest) {
  if (await isDemoSession()) {
    const d = await getDemoMatches();
    return NextResponse.json({
      found: d.rows.length, scanned: d.scanned, emailed: false,
      jobs: d.rows.map((m) => ({ id: m.job_id, title: m.jobs.title, company: m.jobs.company, location: m.jobs.location ?? "", url: m.jobs.url, source: m.jobs.source })),
    });
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { email?: boolean };
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? req.nextUrl.origin;
  const r = await searchNow(createAdminClient(), data.user.id, data.user.email ?? null, { email: !!body.email, siteUrl });
  if ("error" in r) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json(r);
}
