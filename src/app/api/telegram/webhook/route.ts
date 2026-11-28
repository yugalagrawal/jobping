import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendText } from "@/lib/telegram";

interface Update {
  message?: { text?: string; chat: { id: number; type: string }; from?: { username?: string } };
}

/** Telegram calls this when someone messages the bot. Handles /start <token> to link an account. */
async function handle(req: NextRequest) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const update = (await req.json()) as Update;
  const msg = update.message;
  if (!msg?.text || msg.chat.type !== "private") return NextResponse.json({ ok: true });

  const admin = createAdminClient();
  const chatId = msg.chat.id;
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const [rawCmd, rawArg] = msg.text.trim().split(/\s+/);
  const cmd = rawCmd.toLowerCase().split("@")[0] === "/link" ? "/start" : rawCmd.toLowerCase().split("@")[0];
  const arg = rawArg?.toUpperCase();

  if (cmd === "/start" && arg) {
    const { data: tok } = await admin.from("telegram_link_tokens").select("user_id, expires_at").eq("token", arg).maybeSingle();
    if (!tok || new Date(tok.expires_at) < new Date()) {
      await sendText(chatId, "That link has expired. Open JobPing, go to Settings and tap <b>Connect Telegram</b> again.");
      return NextResponse.json({ ok: true });
    }
    await admin.from("telegram_links").delete().eq("chat_id", chatId);
    await admin.from("telegram_links").upsert({ user_id: tok.user_id, chat_id: chatId, username: msg.from?.username ?? null });
    await admin.from("telegram_link_tokens").delete().eq("token", arg);
    await sendText(chatId, "✅ <b>Connected.</b> You'll get your matching jobs here every morning.\n\nCommands: /pause · /resume · /stop · /help");
  } else if (cmd === "/pause" || cmd === "/resume") {
    const { data: link } = await admin.from("telegram_links").select("user_id").eq("chat_id", chatId).maybeSingle();
    if (link) await admin.from("preferences").update({ active: cmd === "/resume" }).eq("user_id", link.user_id);
    await sendText(chatId, link ? (cmd === "/pause" ? "⏸ Daily jobs paused. Send /resume to restart." : "▶️ Daily jobs resumed.") : "This chat isn't linked to an account yet.");
  } else if (cmd === "/stop") {
    await admin.from("telegram_links").delete().eq("chat_id", chatId);
    await sendText(chatId, "Disconnected. You can reconnect any time from Settings.");
  } else {
    await sendText(chatId, `I send you new jobs matching your preferences.\n\nSign in at ${site || "the website"} to set up, then tap <b>Connect Telegram</b>. You can also send <code>/link YOURCODE</code> here with the code shown on that page.\n\n/pause · /resume · /stop`);
  }
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== process.env.TELEGRAM_WEBHOOK_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  try {
    return await handle(req);
  } catch (e) {
    // Always answer 200 so Telegram does not keep retrying the same update.
    console.error("telegram webhook error:", (e as Error).message);
    return NextResponse.json({ ok: true });
  }
}
