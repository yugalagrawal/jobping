import type { Job } from "./jobs/types";
import { SOURCE_LABEL } from "./sources";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function tgCall<T = unknown>(method: string, body: Record<string, unknown>): Promise<T> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return data.result;
}

export const sendText = (chatId: number, text: string) =>
  tgCall("sendMessage", { chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true });

/** Splits a long job list into Telegram-sized (<4096 chars) messages. */
export function formatDigest(jobs: Job[], siteUrl: string): string[] {
  const head = `<b>🧭 ${jobs.length} new job${jobs.length === 1 ? "" : "s"} for you</b>\n`;
  const lines = jobs.map(
    (j) =>
      `\n<b>${esc(j.title)}</b>\n${esc(j.company)} · ${esc((j.location || "Remote").slice(0, 50))}\n<i>${esc(SOURCE_LABEL[j.source] ?? j.source)}</i> · <a href="${esc(j.url)}">Open &amp; apply</a>`,
  );
  const foot = `\n\n<a href="${siteUrl}/dashboard">All matches</a> · <a href="${siteUrl}/settings">Edit preferences</a>`;
  const out: string[] = [];
  let cur = head;
  for (const l of lines) {
    if (cur.length + l.length + foot.length > 3900) {
      out.push(cur);
      cur = "";
    }
    cur += l;
  }
  out.push(cur + foot);
  return out;
}
