"use client";
import { ArrowLeft, ArrowRight, Check, ExternalLink, Mail, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { MultiSelect } from "./MultiSelect";
import { TitlePicker } from "./TitlePicker";
import { CITY_OPTIONS } from "@/lib/cities";
import { TECH_OPTIONS } from "@/lib/jobs/tech";
import { TITLES } from "@/lib/titles";
import { LEVEL_LABEL, levelsForYears } from "@/lib/jobs/match";
import { digitsOnly, normalizePhone } from "@/lib/phone";
import { FREE_SOURCE_IDS, portalSearchLinks } from "@/lib/sources";
import { createClient } from "@/lib/supabase/client";

export interface FlowInitial {
  name: string; titles: string[]; modes: string[]; cities: string[]; years: number | null; months: number;
  companyTypes: string[]; tech: string[]; hour: number; notice: string; phone: string;
}

type StepId = "name" | "titles" | "mode" | "cities" | "years" | "tech" | "companies" | "time" | "notice" | "phone";

const TECH_GROUPS = new Set(["Software engineering", "DevOps, cloud and security", "Quality", "Data and AI"]);
const TECH_OPTS = TECH_OPTIONS.map((label) => ({ label, group: "Tech" }));
/** Tech stack is only asked of people whose picked titles are technical. */
const isTechRole = (titles: string[]) => titles.some((t) => TECH_GROUPS.has(TITLES.find((x) => x.title.toLowerCase() === t.toLowerCase())?.group ?? "") || /engineer|developer|devops|data|sde|software|qa|tester|architect/i.test(t));
const MODES = [["remote", "🏠", "Remote", "Work from anywhere"], ["hybrid", "🔀", "Hybrid", "Some days in the office"], ["onsite", "🏢", "On-site", "Full time in the office"]] as const;
const COMPANY = [["startup", "🚀", "Startups"], ["scaleup", "📈", "Scale-ups"], ["mnc", "🌐", "MNCs"], ["enterprise", "🏢", "Indian enterprises"]] as const;
const NOTICE = [["immediate", "Right away"], ["15", "Up to 15 days"], ["30", "30 days"], ["60", "60 days"], ["90", "90 days or more"]] as const;
const HOURS = Array.from({ length: 18 }, (_, i) => i + 5);
const expText = (y: number, m: number) => [y ? `${y} ${y === 1 ? "year" : "years"}` : "", m ? `${m} ${m === 1 ? "month" : "months"}` : ""].filter(Boolean).join(" ") || "Fresher";
const hourLabel = (h: number) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? "AM" : "PM"}`;

interface Found { id: string; title: string; company: string; location: string; url: string; source: string; tags?: string[]; minYears?: number | null }

export function OnboardingFlow({ userId, email, initial, demo }: { userId: string; email: string; initial: FlowInitial; demo: boolean }) {
  const router = useRouter();
  const [a, setA] = useState(initial);
  const [years, setYears] = useState<number>(initial.years ?? 3);
  const [months, setMonths] = useState<number>(initial.months ?? 0);
  const [changeTime, setChangeTime] = useState(false);
  const [idx, setIdx] = useState(0);
  const [done, setDone] = useState(false);
  const [searching, setSearching] = useState(false);
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<{ jobs: Found[]; emailed: boolean } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const set = <K extends keyof FlowInitial>(k: K, v: FlowInitial[K]) => { setA((p) => ({ ...p, [k]: v })); setErr(""); };
  const toggle = (k: "modes" | "companyTypes", v: string) => set(k, a[k].includes(v) ? a[k].filter((x) => x !== v) : [...a[k], v]);

  const steps = useMemo<StepId[]>(() => {
    const s: StepId[] = ["name", "titles", "mode"];
    if (a.modes.includes("hybrid") || a.modes.includes("onsite")) s.push("cities");
    s.push("years");
    if (isTechRole(a.titles)) s.push("tech");
    s.push("companies", "time", "notice", "phone");
    return s;
  }, [a.modes, a.titles]);
  const step = steps[Math.min(idx, steps.length - 1)];
  const first = a.name.trim().split(/\s+/)[0];
  const optional = step === "companies" || step === "notice" || step === "tech" || step === "phone";

  // Focus the first input of every new question.
  useEffect(() => {
    const t = setTimeout(() => bodyRef.current?.querySelector<HTMLElement>("input:not([type=checkbox])")?.focus(), 80);
    return () => clearTimeout(t);
  }, [step]);

  async function finish(phoneRaw = a.phone) {
    const phone = normalizePhone(phoneRaw);
    if (!phone.ok) return setErr(phone.error);
    setBusy(true);
    if (demo) {
      await fetch("/api/demo/onboard", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: a.name.trim() }) });
    } else {
      const db = createClient();
      const p = await db.from("profiles").update({
        full_name: a.name.trim(), phone: phone.value, job_title: a.titles[0] ?? null, notice_period: a.notice || null, onboarded: true,
      }).eq("id", userId);
      const q = await db.from("preferences").upsert({
        user_id: userId, titles: a.titles, work_modes: a.modes, locations: a.cities, experience_years: years, experience_months: months, levels: levelsForYears(years + months / 12),
        company_types: a.companyTypes, tech_stack: a.tech, delivery_hour: a.hour, email_digest: true, active: true,
        sources: FREE_SOURCE_IDS, updated_at: new Date().toISOString(),
      });
      if (p.error || q.error) { setBusy(false); return setErr("Something went wrong saving that. Please try again."); }
    }
    setBusy(false);

    // Show value straight away: find their current matches and email them now.
    setSearching(true);
    try {
      const res = await fetch("/api/search-now", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: true }) });
      const body = await res.json().catch(() => ({}));
      setResult({ jobs: res.ok ? body.jobs ?? [] : [], emailed: !!body.emailed });
    } catch {
      setResult({ jobs: [], emailed: false });
    }
    setSearching(false);
    setDone(true);
  }

  // Cycles the "working on it" lines while the search runs.
  useEffect(() => {
    if (!searching) return;
    const t = setInterval(() => setTick((n) => n + 1), 2200);
    return () => clearInterval(t);
  }, [searching]);

  function next(e?: React.FormEvent) {
    e?.preventDefault();
    if (step === "name" && a.name.trim().length < 2) return setErr("Tell us what to call you.");
    if (step === "titles" && a.titles.length === 0) return setErr("Add at least one job title, so we know what to look for.");
    if (step === "mode" && a.modes.length === 0) return setErr("Pick at least one.");
    if (step === "cities" && a.cities.length === 0) return setErr("Add at least one city.");
    if (step === "phone") return void finish();
    setErr(""); setIdx((i) => i + 1);
  }
  const back = () => { setErr(""); setIdx((i) => Math.max(0, i - 1)); };

  /* ---------- the question for each step ---------- */
  const Q: Record<StepId, { title: React.ReactNode; sub?: string }> = {
    name: { title: <>Hey there! 👋 What should we call you?</> },
    titles: { title: <>Nice to meet you, {first}! What kind of job are you after?</>, sub: "Pick one or more titles from the list. Short forms like PM or SDE 2 work too." },
    mode: { title: <>How do you like to work?</>, sub: "Pick as many as you like." },
    cities: { title: <>Which cities work for you?</>, sub: "Pick cities from the list, or choose India or Global to look everywhere." },
    years: { title: <>How long have you worked full time?</>, sub: "Paid, full-time work only. Internships don't count." },
    tech: { title: <>Any tech you want to work with?</>, sub: "Optional. Pick a few and we'll keep jobs that use them. Jobs that don't say which tech they use are still shown." },
    companies: { title: <>Any favourite kind of company?</>, sub: "Totally optional. Skip it and we'll show you everything." },
    time: { title: <>When should we email your jobs?</>, sub: "We've set 9 AM. Happy with that? Just continue." },
    notice: { title: <>How soon could you join a new job?</>, sub: "Optional. It helps recruiters know when you're free." },
    phone: { title: <>Last one, {first}! Want to add your mobile number?</>, sub: "Optional. 10 digits, no country code. Recruiters can reach you on this, and we never share it without your OK." },
  };

  if (searching) {
    const lines = ["Saving your preferences", "Searching company career pages", "Checking remote job boards", "Matching jobs to you", "Getting your email ready"];
    return (
      <Shell progress={0.97} label="Almost there">
        <div className="step-in text-center">
          <div className="mx-auto h-16 w-16 animate-spin rounded-full border-4 border-brand-soft border-t-brand" aria-hidden />
          <h1 className="mt-8 text-3xl font-extrabold tracking-tight sm:text-4xl">Finding your first jobs, {first}…</h1>
          <ul className="mx-auto mt-8 max-w-sm space-y-3 text-left" aria-live="polite">
            {lines.map((l, i) => {
              const state = i < Math.min(tick, lines.length - 1) ? "done" : i === Math.min(tick, lines.length - 1) ? "now" : "next";
              return (
                <li key={l} className={`flex items-center gap-3 text-[16px] transition-opacity ${state === "next" ? "opacity-35" : ""}`}>
                  <span className={`grid h-6 w-6 place-items-center rounded-full ${state === "done" ? "bg-ok text-white" : state === "now" ? "bg-brand text-brand-ink" : "bg-line"}`}>{state === "done" ? <Check size={14} /> : state === "now" ? <span className="h-2 w-2 animate-pulse rounded-full bg-white" /> : null}</span>
                  <span className={state === "now" ? "font-semibold" : ""}>{l}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </Shell>
    );
  }

  if (done) {
    const jobs = result?.jobs ?? [];
    const when = hourLabel(a.hour);
    const links = portalSearchLinks(a.titles[0] ?? "jobs", a.cities[0] ?? "India");
    return (
      <Shell progress={1} label="All set" wide>
        <div className="step-in">
          <div className="text-center">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ok-soft text-3xl">🎉</div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">You&apos;re all set, {first}!</h1>
          </div>

          {/* What happens next */}
          <div className="mx-auto mt-8 flex max-w-2xl items-start gap-4 rounded-2xl border border-brand/30 bg-brand-soft p-5">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand text-brand-ink"><Mail size={20} /></span>
            <div>
              <p className="text-lg font-bold">Your next batch of jobs arrives tomorrow at {when} in your email.</p>
              <p className="mt-1 text-[15px] text-ink-2">
                {result?.emailed ? <>And you don&apos;t have to wait: we&apos;ve just emailed today&apos;s matches below to <b className="text-ink">{email}</b>.</> : "Then every day at the same time, only new jobs that fit you."}
              </p>
            </div>
          </div>

          {/* Immediate value */}
          <section className="mx-auto mt-10 max-w-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">{jobs.length ? `Your matches right now · ${jobs.length}` : "Your matches right now"}</h2>
            </div>
            {jobs.length ? (
              <ul className="space-y-3">
                {jobs.map((j, i) => (
                  <li key={j.id} className="company-card flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-bold leading-snug">{j.title}</p>
                      <p className="truncate text-sm text-ink-2">{j.company} · {j.location || "Remote"}</p>
                      {(j.minYears || j.tags?.length) ? <p className="mt-1.5 flex flex-wrap gap-1.5 text-xs">{j.minYears ? <span className="rounded-full bg-warn-soft px-2 py-0.5 font-semibold text-ink-2">{j.minYears}+ yrs</span> : null}{(j.tags ?? []).slice(0, 4).map((t) => <span key={t} className="rounded-full bg-brand-soft px-2 py-0.5 font-semibold text-brand">{t}</span>)}</p> : null}
                    </div>
                    <a href={j.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm shrink-0">View &amp; apply <ExternalLink size={14} /></a>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
                <p className="text-3xl">🔎</p>
                <p className="mt-2 font-bold">No new matches this minute</p>
                <p className="mt-1 text-ink-2">We&apos;ll keep looking and email you at {when}. Meanwhile, try the searches below.</p>
              </div>
            )}
          </section>

          {/* Search links */}
          <section className="mx-auto mt-10 max-w-2xl">
            <h2 className="text-xl font-bold">Search more, one tap</h2>
            <p className="mt-1 text-[15px] text-ink-2">Each button opens the portal with your job and city already filled in.</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {links.map((l) => (
                <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-4 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-[var(--shadow)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.logo} alt="" width={32} height={32} className="h-8 w-8 rounded-md object-contain" />
                  <span className="text-[15px] font-semibold">{l.name}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-ink-3 group-hover:text-brand">Search <ExternalLink size={11} /></span>
                </a>
              ))}
            </div>
          </section>

          <div className="mt-10 text-center">
            <button className="btn btn-primary h-12 px-8 text-base" onClick={() => { router.push("/dashboard?welcome=1"); router.refresh(); }}>Go to my dashboard <ArrowRight size={18} /></button>
            <p className="mt-3 text-sm text-ink-3">You can change your search and email time any time in Settings.</p>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell progress={(idx + 1) / (steps.length + 1)} label={`Step ${idx + 1} of ${steps.length}`}>
      <form onSubmit={next} key={step} className="step-in">
        {/* JobPing asks the question */}
        <div className="flex items-start gap-3">
          <span className="mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full text-brand-ink" style={{ background: "linear-gradient(135deg,var(--brand),var(--brand-2))" }} aria-hidden>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4 20-7Z" /></svg>
          </span>
          <div className="rounded-3xl rounded-tl-md bg-surface px-5 py-4 shadow-sm ring-1 ring-line">
            <h1 className="text-[22px] font-extrabold leading-snug tracking-tight sm:text-[26px]">{Q[step].title}</h1>
            {Q[step].sub && <p className="mt-1.5 text-[15px] text-ink-2">{Q[step].sub}</p>}
          </div>
        </div>

        {/* You answer */}
        <div ref={bodyRef} className="mt-7 pl-0 sm:pl-[52px]">
          {step === "name" && (
            <input className="input !h-14 !rounded-2xl !text-lg" autoComplete="given-name" maxLength={60} placeholder="Your name" value={a.name} onChange={(e) => set("name", e.target.value)} aria-label="Your name" />
          )}

          {step === "titles" && <TitlePicker enterContinues value={a.titles} onChange={(v) => set("titles", v)} />}

          {step === "mode" && (
            <div className="grid gap-3 sm:grid-cols-3">
              {MODES.map(([id, emoji, label, hint]) => {
                const on = a.modes.includes(id);
                return (
                  <button key={id} type="button" aria-pressed={on} onClick={() => toggle("modes", id)} className={`relative rounded-2xl border p-4 text-left transition-all ${on ? "border-brand bg-brand-soft shadow-sm" : "border-line bg-surface hover:border-brand/50"}`}>
                    {on && <span className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-brand text-brand-ink"><Check size={13} /></span>}
                    <span className="text-3xl">{emoji}</span>
                    <p className="mt-2 font-bold">{label}</p>
                    <p className="text-sm text-ink-2">{hint}</p>
                  </button>
                );
              })}
            </div>
          )}

          {step === "cities" && <MultiSelect enterContinues allowCustom customWord="city" label="Cities" options={CITY_OPTIONS} value={a.cities} onChange={(v) => set("cities", v)} placeholder="Search cities, or pick India or Global" />}

          {step === "tech" && <MultiSelect enterContinues allowCustom label="Tech stack" options={TECH_OPTS} value={a.tech} onChange={(v) => set("tech", v)} placeholder="Search tech, like Python or React" />}

          {step === "years" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
                {([["Years", years, setYears, 40], ["Months", months, setMonths, 11]] as const).map(([label, val, setVal, max]) => (
                  <div key={label} className="flex items-center gap-4">
                    <button type="button" aria-label={`${label}: one less`} className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface hover:border-brand/50 disabled:opacity-40" disabled={val <= 0} onClick={() => setVal(Math.max(0, val - 1))}><Minus size={20} /></button>
                    <div className="min-w-20 text-center"><p className="text-5xl font-extrabold tabular-nums">{val}</p><p className="text-sm text-ink-3">{label.toLowerCase()}</p></div>
                    <button type="button" aria-label={`${label}: one more`} className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface hover:border-brand/50 disabled:opacity-40" disabled={val >= max} onClick={() => setVal(Math.min(max, val + 1))}><Plus size={20} /></button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {[0, 1, 2, 3, 5, 8, 12].map((y) => <button key={y} type="button" className="chip" data-on={years === y && months === 0} onClick={() => { setYears(y); setMonths(0); }}>{y === 0 ? "Fresher" : `${y}${y === 12 ? "+" : ""} yr`}</button>)}
              </div>
              <p className="rounded-xl bg-brand-soft px-4 py-3 text-[15px] text-brand">{expText(years, months)}: we&apos;ll show you <b>{levelsForYears(years + months / 12).map((l) => LEVEL_LABEL[l]).join(" and ")}</b> roles.</p>
            </div>
          )}

          {step === "companies" && (
            <div className="grid gap-3 sm:grid-cols-2">
              {COMPANY.map(([id, emoji, label]) => {
                const on = a.companyTypes.includes(id);
                return (
                  <button key={id} type="button" aria-pressed={on} onClick={() => toggle("companyTypes", id)} className={`flex items-center gap-3 rounded-2xl border p-4 text-left font-bold transition-all ${on ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/50"}`}>
                    <span className="text-2xl">{emoji}</span>{label}
                    {on && <span className="ml-auto grid h-5 w-5 place-items-center rounded-full bg-brand text-brand-ink"><Check size={13} /></span>}
                  </button>
                );
              })}
            </div>
          )}

          {step === "time" && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-2xl border border-brand bg-brand-soft p-5">
                <span className="text-4xl">⏰</span>
                <div className="flex-1">
                  <p className="text-3xl font-extrabold tabular-nums">{hourLabel(a.hour)}</p>
                  <p className="text-sm text-ink-2">Every day, India time</p>
                </div>
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-brand-ink"><Check size={16} /></span>
              </div>
              {changeTime ? (
                <select className="input !h-12 !w-auto !rounded-xl font-semibold" value={a.hour} onChange={(e) => set("hour", Number(e.target.value))} aria-label="Email time">
                  {HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}
                </select>
              ) : (
                <button type="button" className="text-[15px] font-semibold text-brand hover:underline" onClick={() => setChangeTime(true)}>Pick a different time</button>
              )}
            </div>
          )}

          {step === "notice" && (
            <div className="flex flex-wrap gap-2.5">
              {NOTICE.map(([id, label]) => <button key={id} type="button" className="chip !px-5 !py-3 !text-[15px]" data-on={a.notice === id} onClick={() => set("notice", a.notice === id ? "" : id)}>{label}</button>)}
            </div>
          )}

          {step === "phone" && (
            <input className="input !h-14 !rounded-2xl !text-lg" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="10-digit mobile number" value={a.phone} onChange={(e) => set("phone", digitsOnly(e.target.value))} aria-label="Mobile number" />
          )}

          {err && <p role="alert" className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-[15px] font-medium text-bad">{err}</p>}

          <div className="mt-8 flex items-center gap-3">
            {idx > 0 && <button type="button" className="btn btn-ghost h-12" onClick={back} aria-label="Go back"><ArrowLeft size={18} /></button>}
            <button className="btn btn-primary h-12 flex-1 px-7 text-base sm:flex-none" disabled={busy}>
              {busy ? "Saving…" : step === "phone" ? "Finish" : "Continue"} {!busy && <ArrowRight size={18} />}
            </button>
            {optional && <button type="button" className="px-2 text-[15px] font-semibold text-ink-3 hover:text-ink" onClick={() => { if (step === "phone") { set("phone", ""); void finish(""); } else { if (step === "tech") set("tech", []); next(); } }}>Skip</button>}
          </div>
        </div>
      </form>
    </Shell>
  );
}

/** Focused page chrome: logo, progress bar, soft background. */
function Shell({ children, progress, label, wide }: { children: React.ReactNode; progress: number; label: string; wide?: boolean }) {
  return (
    <div className="hero-glow flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <span className="rounded-full bg-surface px-3 py-1 text-sm font-semibold text-ink-2 ring-1 ring-line">{label}</span>
      </header>
      <div className="mx-auto h-1.5 w-full max-w-3xl px-4 sm:px-6" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full overflow-hidden rounded-full bg-line"><div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.round(progress * 100)}%`, background: "linear-gradient(90deg,var(--brand),var(--brand-2))" }} /></div>
      </div>
      <main className={`mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-10 sm:px-6 ${wide ? "" : "justify-center"}`}>{children}</main>
    </div>
  );
}
