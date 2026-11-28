import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isDemoSession } from "@/lib/demo";

/** Creates a one-time link token for the signed-in user and returns the Telegram deep link. */
export async function POST() {
  if (await isDemoSession()) return NextResponse.json({ url: `https://t.me/${process.env.TELEGRAM_BOT_USERNAME ?? "JobPing_by_Yugal_Bot"}?start=DEMO1234`, code: "DEMO1234", bot: process.env.TELEGRAM_BOT_USERNAME ?? "JobPing_by_Yugal_Bot" });
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const bot = process.env.TELEGRAM_BOT_USERNAME;
  if (!bot) return NextResponse.json({ error: "Telegram bot is not configured" }, { status: 500 });

  const admin = createAdminClient();
  await admin.from("telegram_link_tokens").delete().eq("user_id", data.user.id);
  // Short code a person can also type into the bot: 8 characters, no look-alike letters (0/O, 1/I).
  const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const token = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  await admin.from("telegram_link_tokens").insert({
    token,
    user_id: data.user.id,
    expires_at: new Date(Date.now() + 15 * 60_000).toISOString(),
  });
  return NextResponse.json({ url: `https://t.me/${bot}?start=${token}`, code: token, bot });
}
