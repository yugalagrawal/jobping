"use client";
import { Check, Mail, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const HOURS = Array.from({ length: 18 }, (_, i) => i + 5);
const hourLabel = (h: number) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? "AM" : "PM"}`;

/** Daily email controls. Every change saves by itself, so there's no Save button to forget. */
export function EmailSettings({ userId, email, initialOn, initialHour }: { userId: string; email: string; initialOn: boolean; initialHour: number }) {
  const router = useRouter();
  const [on, setOn] = useState(initialOn);
  const [hour, setHour] = useState(initialHour);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function save(next: { on?: boolean; hour?: number }) {
    const v = { on: next.on ?? on, hour: next.hour ?? hour };
    setState("saving");
    const { error } = await createClient().from("preferences").update({ email_digest: v.on, delivery_hour: v.hour, active: true }).eq("user_id", userId);
    setState(error ? "error" : "saved");
    if (!error) router.refresh();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2200);
  }

  return (
    <div className="space-y-5">
      <section className={`rounded-3xl border p-6 transition-colors ${on ? "border-brand/30" : "border-line"}`} style={on ? { background: "linear-gradient(135deg, var(--brand-soft), var(--surface) 75%)" } : undefined}>
        <div className="flex items-start gap-4">
          <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${on ? "bg-brand text-brand-ink" : "bg-surface-2 text-ink-3"}`}><Mail size={22} /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold tracking-tight">Daily job email</h2>
            <p className="mt-1 text-[15px] text-ink-2">{on ? <>Sent to <b className="text-ink">{email}</b> every day, only when there are new jobs.</> : "Off. You won't get emails, but your matches still show on your dashboard."}</p>
          </div>
          <button role="switch" aria-checked={on} aria-label="Daily job email" onClick={() => { setOn(!on); void save({ on: !on }); }} className={`relative mt-1 h-8 w-14 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-line"}`}>
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-[30px]" : "left-1"}`} />
          </button>
        </div>

        {on && (
          <div className="mt-6 border-t border-brand/15 pt-5">
            <label htmlFor="hour" className="text-[15px] font-bold">What time should it arrive?</label>
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              <select id="hour" className="input !h-12 !w-auto !rounded-xl text-lg font-bold" value={hour} onChange={(e) => { const h = Number(e.target.value); setHour(h); void save({ hour: h }); }}>
                {HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
              </select>
              <span className="text-[15px] text-ink-2">India time (IST)</span>
            </div>
            <p className="mt-3 text-[15px] text-ink-2">Your next email: <b className="text-ink">tomorrow at {hourLabel(hour)}</b>.</p>
          </div>
        )}
        <p role="status" aria-live="polite" className="mt-4 h-5 text-sm font-semibold text-ok">
          {state === "saving" ? <span className="text-ink-3">Saving…</span> : state === "saved" ? <span className="inline-flex items-center gap-1"><Check size={15} /> Saved</span> : state === "error" ? <span className="text-bad">Couldn&apos;t save. Try again.</span> : ""}
        </p>
      </section>

      <section className="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-surface-2 text-ink-3"><Send size={20} /></span>
        <div className="min-w-0 flex-1"><p className="font-bold">Telegram alerts</p><p className="text-sm text-ink-2">Get jobs in Telegram too.</p></div>
        <span className="badge badge-warn">Coming soon</span>
      </section>
    </div>
  );
}
