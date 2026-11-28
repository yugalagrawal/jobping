import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({ email: z.string().email().max(200), interest: z.string().max(60).optional() });

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "The waitlist isn't open yet. Please check back soon." }, { status: 503 });
  }
  const { error } = await createAdminClient()
    .from("waitlist")
    .upsert({ email: parsed.data.email.toLowerCase(), interest: parsed.data.interest ?? "premium" }, { onConflict: "email" });
  if (error) return NextResponse.json({ error: "Could not save. Try again." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
