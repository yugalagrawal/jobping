"use client";
import { CheckCircle2, ExternalLink, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const POLL_MS = 2000;
const POLL_TRIES = 150; // 5 minutes

export function TelegramConnect({ connected, username }: { connected: boolean; username?: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [code, setCode] = useState("");
  const [bot, setBot] = useState("");
  const [copied, setCopied] = useState(false);
  const [expired, setExpired] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => { if (timer.current) { clearInterval(timer.current); timer.current = null; } };
  useEffect(() => stop, []);

  async function createLink() {
    setBusy(true); setError(""); setExpired(false); stop();
    try {
      const res = await fetch("/api/telegram/connect", { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) { setError(body.error ?? "Could not start the connection. Please try again."); return; }
      setUrl(body.url); setCode(body.code ?? ""); setBot(body.bot ?? ""); setCopied(false);
      // A pop-up opened after a network call is often blocked, so also show a real link the user can click.
      window.open(body.url, "_blank", "noopener");
      const supabase = createClient();
      let tries = 0;
      timer.current = setInterval(async () => {
        tries++;
        const { data } = await supabase.from("telegram_links").select("chat_id").maybeSingle();
        if (data) { stop(); setUrl(""); router.refresh(); }
        else if (tries >= POLL_TRIES) { stop(); setExpired(true); setUrl(""); }
      }, POLL_MS);
    } catch {
      setError("Network problem. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    await createClient().from("telegram_links").delete().neq("chat_id", 0);
    setBusy(false);
    router.refresh();
  }

  if (connected) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-semibold text-ok"><CheckCircle2 size={20} /> Connected{username ? ` as @${username}` : ""}</p>
        <button className="btn btn-ghost btn-sm" onClick={disconnect} disabled={busy}>Disconnect</button>
      </div>
    );
  }

  if (url) {
    return (
      <div className="space-y-3 rounded-xl bg-brand-soft p-4">
        <p className="font-semibold">Connect in 30 seconds</p>
        <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><Send size={17} /> Open Telegram <ExternalLink size={14} /></a>
        <p className="hint">Or use the button, then tap <b>Start</b>. This page updates by itself once connected. The code works for 15 minutes.</p>
        {code && (
          <div className="rounded-lg border border-line bg-surface p-3 text-sm">
            <p className="font-semibold">Most reliable way</p>
            <p className="mt-1 text-ink-2">Open <b>@{bot}</b> in Telegram, tap Start, then send this message:</p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 rounded-md bg-surface-2 px-3 py-2 text-base font-bold tracking-wider">/link {code}</code>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard?.writeText(`/link ${code}`).then(() => setCopied(true)).catch(() => {}); }}>{copied ? "Copied" : "Copy"}</button>
            </div>
          </div>
        )}
        <button className="text-sm font-semibold text-brand" onClick={createLink} disabled={busy}>Get a new link</button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <button className="btn btn-primary" onClick={createLink} disabled={busy}><Send size={17} />{busy ? "Creating link…" : "Connect Telegram"}</button>
      {expired && <p role="status" className="text-sm text-ink-2">That link timed out. Click the button to get a new one.</p>}
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    </div>
  );
}
