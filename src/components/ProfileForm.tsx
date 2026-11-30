"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { digitsOnly, displayPhone, normalizePhone } from "@/lib/phone";

export interface ProfileValue { full_name: string; phone: string; job_title: string; notice_period: string; search_urgency: string }

const NOTICE = [["immediate", "Immediate"], ["15", "Up to 15 days"], ["30", "30 days"], ["60", "60 days"], ["90", "90 days or more"]];
const URGENCY = [["active", "Actively looking"], ["open", "Open to the right offer"], ["exploring", "Just exploring"]];

export function ProfileForm({ userId, initial, onDone, submitLabel, demo }: { userId: string; initial: ProfileValue; onDone?: () => void; submitLabel: string; demo?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState<ProfileValue>({ ...initial, phone: displayPhone(initial.phone) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const set = (k: keyof ProfileValue, val: string) => { setV((p) => ({ ...p, [k]: val })); setSaved(false); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const name = v.full_name.trim();
    if (name.length < 2) errs.full_name = "Tell us what to call you.";
    const phone = normalizePhone(v.phone);
    if (!phone.ok) errs.phone = phone.error;
    setError(errs);
    if (Object.keys(errs).length || !phone.ok) return;

    setBusy(true);
    if (demo) {
      await fetch("/api/demo/onboard", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    } else {
      const { error } = await createClient().from("profiles").update({
        full_name: name, phone: phone.value, job_title: v.job_title.trim() || null,
        notice_period: v.notice_period || null, search_urgency: v.search_urgency || null, onboarded: true,
      }).eq("id", userId);
      if (error) { setBusy(false); return setError({ form: "Could not save. Please try again." }); }
    }
    setBusy(false); setSaved(true);
    set("phone", displayPhone(phone.value ?? ""));
    if (onDone) onDone(); else router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-7" noValidate>
      <div className="space-y-1.5">
        <label className="label" htmlFor="name">What should we call you?</label>
        <input id="name" className="input" autoComplete="given-name" maxLength={60} placeholder="e.g. Yugal" value={v.full_name} onChange={(e) => set("full_name", e.target.value)} aria-invalid={!!error.full_name} />
        {error.full_name && <p role="alert" className="text-sm text-bad">{error.full_name}</p>}
      </div>

      <div className="space-y-1.5">
        <label className="label" htmlFor="phone">Phone number <span className="font-normal text-ink-3">(optional)</span></label>
        <input id="phone" className="input" type="tel" autoComplete="tel-national" inputMode="numeric" maxLength={10} placeholder="10-digit mobile number" value={v.phone} onChange={(e) => set("phone", digitsOnly(e.target.value))} aria-invalid={!!error.phone} />
        <p className="hint">Optional. If you add one, recruiters can reach you on it, and we never share it without your permission.</p>
        {error.phone && <p role="alert" className="text-sm text-bad">{error.phone}</p>}
      </div>

      <div className="space-y-1.5">
        <label className="label" htmlFor="role">Current or most recent job title <span className="font-normal text-ink-3">(optional)</span></label>
        <input id="role" className="input" maxLength={80} placeholder="e.g. Product Manager" value={v.job_title} onChange={(e) => set("job_title", e.target.value)} />
        <p className="hint">We use this to suggest the right jobs for you.</p>
      </div>

      <div className="space-y-2">
        <p className="label">How soon can you join?</p>
        <div className="flex flex-wrap gap-2">
          {NOTICE.map(([id, label]) => <button type="button" key={id} className="chip" data-on={v.notice_period === id} onClick={() => set("notice_period", v.notice_period === id ? "" : id)}>{label}</button>)}
        </div>
      </div>

      <div className="space-y-2">
        <p className="label">Where are you in your job search?</p>
        <div className="flex flex-wrap gap-2">
          {URGENCY.map(([id, label]) => <button type="button" key={id} className="chip" data-on={v.search_urgency === id} onClick={() => set("search_urgency", v.search_urgency === id ? "" : id)}>{label}</button>)}
        </div>
      </div>

      {error.form && <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-bad">{error.form}</p>}
      <div className="flex items-center gap-4">
        <button className="btn btn-primary h-12 px-7" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        {saved && <span className="text-sm font-semibold text-ok">✓ Saved</span>}
      </div>
    </form>
  );
}
