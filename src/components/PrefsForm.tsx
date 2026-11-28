"use client";
import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { SOURCES } from "@/lib/sources";
import { LEVEL_LABEL, levelsForYears } from "@/lib/jobs/match";
import { TagInput } from "./TagInput";

export interface PrefsValue {
  titles: string[]; exclude_keywords: string[]; locations: string[]; work_modes: string[]; levels: string[];
  experience_years: number | null; company_types: string[]; company_sizes: string[]; delivery_hour: number; email_digest: boolean; min_salary: number | null; salary_currency: string; sources: string[];
}

const COMPANY_TYPES = [["startup", "Startup"], ["scaleup", "Scale-up"], ["mnc", "MNC"], ["enterprise", "Indian enterprise"]];
const COMPANY_SIZES = [["<100", "Under 100"], ["100-500", "100–500"], ["500-5k", "500–5,000"], ["5k+", "5,000+"]];
const hourLabel = (h: number) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? "AM" : "PM"}`;
const HOURS = Array.from({ length: 18 }, (_, i) => i + 5); // 5 AM to 10 PM
const MODES = [["remote", "Remote"], ["hybrid", "Hybrid"], ["onsite", "On-site"]];
const TITLE_IDEAS = ["Product Manager", "Software Engineer", "Data Analyst", "UX Designer", "Marketing Manager", "Business Analyst", "Engineering Manager", "Sales Manager"];
const CITY_IDEAS = ["Bangalore", "Mumbai", "Delhi NCR", "Hyderabad", "Pune", "Chennai", "India"];

function Section({ n, title, hint, children }: { n: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div><h2 className="flex items-center gap-2 text-lg font-bold"><span className="grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-xs text-brand">{n}</span>{title}</h2>{hint && <p className="hint mt-1">{hint}</p>}</div>
      {children}
    </section>
  );

}

export function PrefsForm({ userId, initial, plan, redirectTo, submitLabel }: { userId: string; initial: PrefsValue; plan: "free" | "premium"; redirectTo?: string; submitLabel: string }) {
  const router = useRouter();
  const [v, setV] = useState<PrefsValue>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof PrefsValue>(k: K, val: PrefsValue[K]) => { setV((p) => ({ ...p, [k]: val })); setSaved(false); };
  const toggle = (k: "work_modes" | "sources" | "company_types" | "company_sizes", id: string) => set(k, v[k].includes(id) ? v[k].filter((x) => x !== id) : [...v[k], id]);
  const needsPlace = v.work_modes.includes("hybrid") || v.work_modes.includes("onsite");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (v.titles.length === 0) return setError("Add at least one job title so we know what to look for.");
    if (v.work_modes.length === 0) return setError("Pick at least one work mode.");
    if (needsPlace && v.locations.length === 0) return setError("Add a location for hybrid or on-site jobs.");
    if (v.sources.length === 0) return setError("Pick at least one source.");
    setBusy(true);
    const { error } = await createClient().from("preferences").upsert({ user_id: userId, ...v, levels: levelsForYears(v.experience_years), min_salary: v.min_salary || null, updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) return setError("Could not save. Please try again.");
    setSaved(true);
    if (redirectTo) { router.push(redirectTo); router.refresh(); }
  }

  return (
    <form onSubmit={save} className="space-y-9">
      <Section n="1" title="What jobs do you want?" hint="Press Enter after each title. We also understand short forms like PM and SDE.">
        <TagInput value={v.titles} onChange={(x) => set("titles", x)} placeholder="e.g. Product Manager" suggestions={TITLE_IDEAS} />
      </Section>

      <Section n="2" title="How do you want to work?">
        <div className="flex flex-wrap gap-2">
          {MODES.map(([id, label]) => <button type="button" key={id} className="chip" data-on={v.work_modes.includes(id)} onClick={() => toggle("work_modes", id)}>{label}</button>)}
        </div>
        {needsPlace && (
          <div className="space-y-2 pt-1">
            <label className="label">Which cities?</label>
            <TagInput value={v.locations} onChange={(x) => set("locations", x)} placeholder="e.g. Bangalore" suggestions={CITY_IDEAS} />
          </div>
        )}
        {v.work_modes.includes("remote") && <p className="hint">Remote jobs are limited to roles open to people in India or worldwide.</p>}
      </Section>

      <Section n="3" title="Years of full-time experience" hint="Count paid, full-time work only. Internships and part-time work don't count.">
        <div className="flex flex-wrap items-center gap-3">
          <input className="input !w-32" type="number" min={0} max={50} inputMode="numeric" placeholder="e.g. 4" aria-label="Years of full-time experience"
            value={v.experience_years ?? ""} onChange={(e) => set("experience_years", e.target.value === "" ? null : Math.min(50, Math.max(0, Math.floor(Number(e.target.value)))))} />
          <span className="text-ink-2">years</span>
        </div>
        <p className="hint">
          {v.experience_years == null
            ? "Leave empty to see jobs at every level."
            : <>We&apos;ll show <b>{levelsForYears(v.experience_years).map((l) => LEVEL_LABEL[l]).join(" and ")}</b> roles: your level plus one step up.</>}
        </p>
      </Section>

      <Section n="4" title="Expected salary" hint="Saved to your profile. Most listings do not publish pay, so we cannot filter on it yet. We will use it as listings add salary data.">
        <div className="flex gap-2">
          <select className="input !w-28" value={v.salary_currency} onChange={(e) => set("salary_currency", e.target.value)} aria-label="Currency">
            {["INR", "USD", "EUR", "GBP"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input className="input" type="number" min={0} inputMode="numeric" placeholder={v.salary_currency === "INR" ? "Yearly, e.g. 4000000" : "Yearly, e.g. 60000"} value={v.min_salary ?? ""} onChange={(e) => set("min_salary", e.target.value ? Number(e.target.value) : null)} />
        </div>
      </Section>

      <Section n="5" title="Type of company" hint="Optional. Applies to companies we know about; jobs at other companies are still shown.">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {COMPANY_TYPES.map(([id, label]) => <button type="button" key={id} className="chip" data-on={v.company_types.includes(id)} onClick={() => toggle("company_types", id)}>{label}</button>)}
          </div>
          <div>
            <p className="label mb-2">Team size</p>
            <div className="flex flex-wrap gap-2">
              {COMPANY_SIZES.map(([id, label]) => <button type="button" key={id} className="chip" data-on={v.company_sizes.includes(id)} onClick={() => toggle("company_sizes", id)}>{label}</button>)}
            </div>
          </div>
        </div>
      </Section>

      <Section n="6" title="Skip these words" hint="Jobs with these in the title are hidden.">
        <TagInput value={v.exclude_keywords} onChange={(x) => set("exclude_keywords", x)} placeholder="e.g. intern, analyst" />
      </Section>

      <Section n="7" title="Where should we search?">
        <div className="card divide-y divide-line shadow-none">
          {SOURCES.map((s) => {
            const locked = s.tier === "premium" && plan !== "premium";
            const disabled = locked || !s.live;
            const on = v.sources.includes(s.id) && !disabled;
            return (
              <label key={s.id} className={`flex items-start gap-3 p-4 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
                <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--brand)]" checked={on} disabled={disabled} onChange={() => toggle("sources", s.id)} />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{s.name}</span><span className="text-sm text-ink-2">{s.blurb}</span></span>
                {s.tier === "premium" ? <span className="badge badge-warn shrink-0"><Lock size={11} /> Premium{!s.live && " · soon"}</span> : <span className="badge badge-ok shrink-0">Free</span>}
              </label>
            );
          })}
        </div>
      </Section>

      <Section n="8" title="Daily email" hint="We email you new matches once a day. Times are India time (IST).">
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" className="h-4 w-4 accent-[var(--brand)]" checked={v.email_digest} onChange={(e) => set("email_digest", e.target.checked)} />
          <span className="font-medium">Email me new jobs every day</span>
        </label>
        <div className="flex items-center gap-3">
          <label htmlFor="hour" className="label">Send at</label>
          <select id="hour" className="input !w-40" disabled={!v.email_digest} value={v.delivery_hour} onChange={(e) => set("delivery_hour", Number(e.target.value))}>
            {HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
          </select>
          <span className="hint">IST</span>
        </div>
        <p className="hint">No new matches? We send nothing, so there&apos;s no spam. You can unsubscribe from any email.</p>
      </Section>

      {error && <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm font-medium text-bad">{error}</p>}
      <div className="flex items-center gap-4">
        <button className="btn btn-primary h-12 px-7" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        {saved && <span className="text-sm font-semibold text-ok">✓ Saved</span>}
      </div>
    </form>
  );
}
