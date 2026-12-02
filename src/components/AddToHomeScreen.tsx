"use client";
import { Share, Smartphone, X } from "lucide-react";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void> };
const KEY = "jp_a2hs_dismissed";

/** Once someone has their first results, offer to put JobPing on their phone's home screen. Phones only, once. */
export function AddToHomeScreen() {
  const [mode, setMode] = useState<"" | "ios" | "android">("");
  const [ev, setEv] = useState<InstallEvent | null>(null);

  useEffect(() => {
    try { if (localStorage.getItem(KEY)) return; } catch { /* storage blocked: still show */ }
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone) return;
    const ua = navigator.userAgent;
    const phone = /iPhone|iPad|iPod|Android/i.test(ua) && window.innerWidth < 900;
    if (!phone) return;
    if (/iPhone|iPad|iPod/i.test(ua)) { const t = setTimeout(() => setMode("ios"), 0); return () => clearTimeout(t); }
    const onPrompt = (e: Event) => { e.preventDefault(); setEv(e as InstallEvent); setMode("android"); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const close = () => { setMode(""); try { localStorage.setItem(KEY, "1"); } catch { /* ignore */ } };
  if (!mode) return null;
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-brand/25 bg-brand-soft p-3.5" role="region" aria-label="Add JobPing to your home screen">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-brand-ink"><Smartphone size={18} /></span>
      <div className="min-w-0 flex-1 text-[14px] leading-snug">
        <p className="font-bold text-ink">Keep JobPing one tap away</p>
        {mode === "ios" ? (
          <p className="mt-0.5 text-ink-2">Tap <Share size={13} className="mx-0.5 inline -translate-y-px" /> Share, then <b>Add to Home Screen</b>.</p>
        ) : (
          <button className="btn btn-primary btn-sm mt-2" onClick={async () => { await ev?.prompt(); close(); }}>Add to home screen</button>
        )}
      </div>
      <button className="-mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-surface" aria-label="Dismiss" onClick={close}><X size={17} /></button>
    </div>
  );
}
