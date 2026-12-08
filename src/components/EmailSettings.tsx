"use client";
import { Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { DELIVERY_LABEL } from "@/lib/delivery";

/** Daily email summary. Timing and Telegram are premium and not available yet: tapping them opens a "coming soon" popup. */
export function EmailSettings({ email }: { email: string }) {
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <section className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-line bg-surface p-5 shadow-sm">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand text-brand-ink"><Mail size={20} /></span>
        <div className="min-w-0 flex-1 basis-48">
          <h2 className="text-lg font-extrabold tracking-tight">Daily email at {DELIVERY_LABEL}</h2>
          <p className="truncate text-sm text-ink-2">{email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {([["⏰", "Edit email timing"], ["✈️", "Telegram alerts"]] as const).map(([emoji, label]) => (
            <button key={label} type="button" onClick={() => setOpen(label)} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-semibold hover:border-brand/50">
              <span aria-hidden>{emoji}</span>{label}<span aria-hidden className="text-xs">🔒</span>
            </button>
          ))}
        </div>
      </section>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label="Premium feature" className="w-full max-w-sm rounded-3xl bg-surface p-7 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-4xl" aria-hidden>🔒</p>
            <h3 className="mt-3 text-xl font-extrabold tracking-tight">Premium feature</h3>
            <p className="mt-1 text-ink-2">{open} is coming soon.</p>
            <button type="button" autoFocus className="btn btn-primary mt-5 w-full" onClick={() => setOpen(null)}>Got it</button>
          </div>
        </div>
      )}
    </>
  );
}
