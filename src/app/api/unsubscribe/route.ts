import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { validUnsubscribe } from "@/lib/email";

async function turnOff(req: NextRequest) {
  const u = req.nextUrl.searchParams.get("u") ?? "";
  const s = req.nextUrl.searchParams.get("s") ?? "";
  if (!u || !validUnsubscribe(u, s)) return false;
  const { error } = await createAdminClient().from("preferences").update({ email_digest: false }).eq("user_id", u);
  return !error;
}

/** Link in the email footer. */
export async function GET(req: NextRequest) {
  const ok = await turnOff(req);
  return NextResponse.redirect(new URL(ok ? "/unsubscribed" : "/unsubscribed?error=1", req.url));
}

/** One-click unsubscribe sent by Gmail/Yahoo when the user taps "Unsubscribe" in their inbox. */
export async function POST(req: NextRequest) {
  return NextResponse.json({ ok: await turnOff(req) });
}
