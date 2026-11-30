"use client";
import { Check, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { LEVEL_LABEL, levelsForYears } from "@/lib/jobs/match";
import { SOURCES } from "@/lib/sources";
import { TitlePicker } from "./TitlePicker";
import { TagInput } from "./TagInput";
import { MultiSelect } from "./MultiSelect";
import { CITY_OPTIONS } from "@/lib/cities";
import { TECH_OPTIONS } from "@/lib/jobs/tech";

export interface PrefsValue {
  titles: string[]; exclude_keywords: string[]; locations: string[]; work_modes: string[]; levels: string[];
  experience_years: number | null; experience_months: number; company_types: string[]; company_sizes: string[]; tech_stack: string[]; delivery_hour: number; email_digest: boolean;
  min_salary: number | null; salary_currency: string; sources: string[];
}

const MODES = [["remote", "🏠", "Remote", "From anywhere"], ["hybrid", "🔀", "Hybrid", "Some office days"], ["onsite", "🏢", "On-site", "In the office"]] as const;
const COMPANY_TYPES = [["startup", "🚀 Startups"], ["scaleup", "📈 Scale-ups"], ["mnc", "🌐 MNCs"], ["enterprise", "🏢 Indian enterprises"]] as const;
const COMPANY_SIZES = [["<100", "Under 100"], ["100-500", "100–500"], ["500-5k", "500–5,000"], ["5k+", "5,000+"]] as const;
const TECH_OPTS = TECH_OPTIONS.map((label) => ({ label, group: "Tech" }));

function Card({ emoji, title, hint, children }: { emoji: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl" aria-hidden>{emoji}</span>
        <div><h2 className="text-lg font-extrabold tracking-tight">{title}</h2>{hint && <p className="mt-0.5 text-sm text-ink-2">{hint}</p>}</div>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Stepper({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <button type="button" aria-label={`${label}: one less`} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - 1))} className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface hover:border-brand/50 disabled:opacity-40"><Minus size={18} /></button>
      <div className="min-w-16 text-center"><p className="text-3xl font-extrabold tabular-nums">{value}</p><p className="text-xs text-ink-3">{label.toLowerCase()}</p></div>
      <button type="button" aria-label={`${label}: one more`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-surface hover:border-brand/50 disabled:opacity-40"><Plus size={18} /></button>
    </div>
  );
}

export function PrefsForm({ userId, initial }: { userId: string; initial: PrefsValue }) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial); // what is stored right now
  const [v, setV] = useState<PrefsValue>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [justSaved, setJustSaved] = useState(false);
  const set = <K extends keyof PrefsValue>(k: K, val: PrefsValue[K]) => { setV((p) => ({ ...p, [k]: val })); setJustSaved(false); setError(""); };
  const toggle = (k: "work_modes" | "sources" | "company_types" | "company_sizes", id: string) => set(k, v[k].includes(id) ? v[k].filter((x) => x !== id) : [...v[k], id]);
  const dirty = useMemo(() => JSON.stringify(v) !== JSON.stringify(saved), [v, saved]);
  const needsPlace = v.work_modes.includes("hybrid") || v.work_modes.includes("onsite");
  const years = v.experience_years ?? 0;

  async function save() {
    if (v.titles.length === 0) return setError("Add at least one job title.");
    if (v.work_modes.length === 0) return setError("Pick at least one way of working.");
    if (needsPlace && v.locations.length === 0) return setError("Add a city for hybrid or on-site jobs.");
    if (v.sources.length === 0) return setError("Pick at least one place to search.");
    setBusy(true);
    const { error } = await createClient().from("preferences").upsert({
      user_id: userId, titles: v.titles, exclude_keywords: v.exclude_keywords, locations: v.locations, work_modes: v.work_modes,
      experience_years: v.experience_years, experience_months: v.experience_months,
      levels: levelsForYears(v.experience_years == null ? null : v.experience_years + v.experience_months / 12),
      company_types: v.company_types, company_sizes: v.company_sizes, tech_stack: v.tech_stack, min_salary: v.min_salary || null, salary_currency: v.salary_currency,
      sources: v.sources, updated_at: new Date().toISOString(),
    });
    setBusy(false);
    if (error) return setError("Couldn't save. Please try again.");
    setSaved(v); setJustSaved(true); router.refresh();
    setTimeout(() => setJustSaved(false), 2500);
  }

  return (
    <div className="space-y-5 pb-28">
      <Card emoji="🎯" title="Jobs you want" hint="Pick one or more titles from the list. Short forms like PM or SDE 2 work too.">
        <TitlePicker value={v.titles} onChange={(x) => set("titles", x)} />
      </Card>

      <Card emoji="🌍" title="How and where" hint="Pick as many as you like.">
        <div className="grid gap-3 sm:grid-cols-3">
          {MODES.map(([id, emoji, label, hint]) => {
            const on = v.work_modes.includes(id);
            return (
              <button key={id} type="button" aria-pressed={on} onClick={() => toggle("work_modes", id)} className={`relative rounded-2xl border p-4 text-left transition-all ${on ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/50"}`}>
                {on && <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-brand text-brand-ink"><Check size={13} /></span>}
                <span className="text-2xl">{emoji}</span><p className="mt-1 font-bold">{label}</p><p className="text-sm text-ink-2">{hint}</p>
              </button>
            );
          })}
        </div>
        {needsPlace && (
          <div className="space-y-2">
            <p className="label">Which cities?</p>
            <MultiSelect allowCustom customWord="city" label="Cities" options={CITY_OPTIONS} value={v.locations} onChange={(x) => set("locations", x)} placeholder="Search cities, or pick India or Global" />
          </div>
        )}
        {v.work_modes.includes("remote") && <p className="hint">Remote jobs are limited to roles open to people in India or worldwide.</p>}
      </Card>

      <Card emoji="📈" title="Full-time experience" hint="Paid, full-time work only. Internships don't count.">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <Stepper label="Years" value={years} max={40} onChange={(n) => set("experience_years", n)} />
          <Stepper label="Months" value={v.experience_months} max={11} onChange={(n) => { if (v.experience_years == null) set("experience_years", 0); set("experience_months", n); }} />
        </div>
        <p className="rounded-xl bg-brand-soft px-4 py-3 text-[15px] text-brand">We&apos;ll show you <b>{levelsForYears(years + v.experience_months / 12).map((l) => LEVEL_LABEL[l]).join(" and ")}</b> roles.</p>
      </Card>

      <Card emoji="🧑‍💻" title="Tech stack" hint="Optional. We keep jobs that use any of these, and jobs that don't say which tech they use.">
        <MultiSelect allowCustom label="Tech stack" options={TECH_OPTS} value={v.tech_stack} onChange={(x) => set("tech_stack", x)} placeholder="Search tech, like Python or React" />
      </Card>

      <Card emoji="🏢" title="Kind of company" hint="Optional. Leave empty to see everything.">
        <div>
          <p className="label mb-2">Type</p>
          <div className="flex flex-wrap gap-2">{COMPANY_TYPES.map(([id, label]) => <button key={id} type="button" className="chip" data-on={v.company_types.includes(id)} onClick={() => toggle("company_types", id)}>{label}</button>)}</div>
        </div>
        <div>
          <p className="label mb-2">Team size</p>
          <div className="flex flex-wrap gap-2">{COMPANY_SIZES.map(([id, label]) => <button key={id} type="button" className="chip" data-on={v.company_sizes.includes(id)} onClick={() => toggle("company_sizes", id)}>{label}</button>)}</div>
        </div>
      </Card>

      <Card emoji="🚫" title="Words to skip" hint="Jobs with these words in the title are hidden.">
        <TagInput value={v.exclude_keywords} onChange={(x) => set("exclude_keywords", x)} placeholder="e.g. intern, analyst" />
      </Card>

      <Card emoji="🔎" title="Where we look" hint="We check these every day. Turn off any you don't want.">
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {SOURCES.map((s) => {
            const on = v.sources.includes(s.id);
            return (
              <li key={s.id}>
                <label className="flex cursor-pointer items-center gap-3.5 bg-surface p-3.5 hover:bg-surface-2/60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.logo} alt="" width={28} height={28} className="h-7 w-7 shrink-0 rounded-md object-contain" />
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{s.name}</span></span>
                  <input type="checkbox" className="h-5 w-5 accent-[var(--brand)]" checked={on} onChange={() => toggle("sources", s.id)} />
                </label>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card emoji="💰" title="Expected salary" hint="Optional. Most listings don't show pay yet, so this doesn't filter jobs for now.">
        <div className="flex gap-2">
          <select className="input !w-28" value={v.salary_currency} onChange={(e) => set("salary_currency", e.target.value)} aria-label="Currency">{["INR", "USD", "EUR", "GBP"].map((c) => <option key={c}>{c}</option>)}</select>
          <input className="input" type="number" min={0} inputMode="numeric" placeholder={v.salary_currency === "INR" ? "Yearly, e.g. 4000000" : "Yearly, e.g. 60000"} value={v.min_salary ?? ""} onChange={(e) => set("min_salary", e.target.value ? Number(e.target.value) : null)} />
        </div>
      </Card>

      {/* Appears only when something changed, and stays in reach on phones */}
      {(dirty || justSaved || error) && (
        <div className="fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow)] sm:bottom-5">
          <p role="status" className={`min-w-0 flex-1 truncate pl-2 text-[15px] font-semibold ${error ? "text-bad" : justSaved ? "text-ok" : "text-ink-2"}`}>{error || (justSaved ? "✓ Saved" : "You have unsaved changes")}</p>
          {dirty && !justSaved && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setV(saved); setError(""); }} disabled={busy}>Discard</button>}
          {dirty && !justSaved && <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>}
        </div>
      )}
    </div>
  );
}
