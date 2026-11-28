import Link from "next/link";
import { ArrowRight, BellRing, Building2, Globe2, ListFilter, Mail, ShieldCheck } from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { SOURCES } from "@/lib/sources";

const STEPS = [
  { icon: ListFilter, title: "Tell us what you want", body: "Job titles, location, remote or office, seniority and the salary you expect. Two minutes, once." },
  { icon: Mail, title: "Pick your email time", body: "Choose the hour you want your jobs, like 8 AM. No app to install and no password to remember." },
  { icon: BellRing, title: "Wake up to matches", body: "Every morning we scan our sources and send only new jobs that fit, each with a direct apply link." },
];

const FAQ = [
  { q: "Does JobPing apply to jobs for me?", a: "No. We find the jobs and send you the direct link. You apply on the company's own page, so you stay in control of what is sent in your name." },
  { q: "Why not LinkedIn, Naukri or Indeed?", a: "Those sites do not allow automated collection of their listings. Instead we open them for you with your search already filled in, so you can check them in one tap." },
  { q: "How much does it cost?", a: "The free plan covers daily matches from career pages and remote boards. Premium adds more sources and higher limits, and is coming soon." },
  { q: "Can I get jobs on Telegram or WhatsApp?", a: "Telegram alerts are coming soon. For now your matches arrive by email, and you can also see them on your dashboard any time." },
  { q: "What do you do with my data?", a: "Only what is needed to match jobs: your email and preferences. We never sell it, and you can delete your account and everything in it from Settings." },
];

export default function Home() {
  const free = SOURCES.filter((s) => s.tier === "free");
  const premium = SOURCES.filter((s) => s.tier === "premium");
  return (
    <>
      <SiteNav />
      <main>
        <section className="hero-glow">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
            <div className="rise">
              <span className="badge mb-5"><Globe2 size={13} /> Built for job seekers in India and remote worldwide</span>
              <h1 className="text-[40px] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
                Stop searching.<br />
                <span className="gradient-text">Get pinged</span> when the right job appears.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
                Set up your job search once. JobPing checks company career pages and remote job boards every day and emails you only the new matches, at the time you choose.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/signup" className="btn btn-primary h-12 px-6 text-base">Start free <ArrowRight size={18} /></Link>
                <Link href="/#how" className="btn btn-ghost h-12 px-6 text-base">See how it works</Link>
              </div>
              <p className="mt-4 text-sm text-ink-3">Free to start. No credit card.</p>
            </div>

            <div className="rise [animation-delay:120ms]" aria-hidden>
              <div className="mx-auto w-full max-w-sm rounded-[28px] border border-line bg-surface p-3 shadow-[var(--shadow)]">
                <div className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full text-brand-ink" style={{ background: "linear-gradient(135deg,var(--brand),var(--brand-2))" }}><Mail size={16} /></span>
                  <div><p className="text-sm font-semibold">JobPing</p><p className="text-xs text-ink-3">to you · today 8:00 AM</p></div>
                </div>
                <div className="space-y-3 p-3">
                  <div className="rounded-2xl rounded-tl-md bg-surface-2 p-4 text-sm">
                    <p className="font-semibold">3 new Product Manager jobs for you today</p>
                    {[
                      ["Senior Product Manager", "Meesho · Bangalore", "Career page"],
                      ["Product Manager, Platform", "Bitwarden · Anywhere in the World", "We Work Remotely"],
                      ["Group Product Manager", "Meesho · Bangalore", "Career page"],
                    ].map(([t, c, s]) => (
                      <div key={t + c} className="mt-3 border-t border-line pt-3">
                        <p className="font-semibold">{t}</p>
                        <p className="text-ink-2">{c}</p>
                        <p className="mt-0.5 text-xs text-ink-3"><i>{s}</i> · <span className="text-brand underline">View &amp; apply</span></p>
                      </div>
                    ))}
                  </div>
                  <p className="text-center text-xs text-ink-3">Example email</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Three steps, then it runs itself</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="card p-6">
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand"><s.icon size={22} /></span>
                  <span className="text-sm font-semibold text-ink-3">0{i + 1}</span>
                </div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-ink-2">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="sources" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Where we look</h2>
              <p className="mt-4 leading-relaxed text-ink-2">
                We read the sources that publish jobs for people to find: company career pages and remote job boards. Fresh jobs, direct links, no reposted duplicates.
              </p>
              <p className="mt-4 flex items-start gap-2 text-sm text-ink-3"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-ok" /> For LinkedIn, Naukri, Indeed, Wellfound and Instahyre we open a search already filled in with your preferences.</p>
            </div>
            <div className="card divide-y divide-line">
              {[...free, ...premium].map((s) => (
                <div key={s.id} className="flex items-start gap-4 p-4">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-2"><Building2 size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-sm text-ink-2">{s.blurb}</p>
                  </div>
                  {s.tier === "free" ? <span className="badge badge-ok">Free</span> : <span className="badge badge-warn">Premium · soon</span>}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight">Questions</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((f) => (
              <details key={f.q} className="card group p-5 open:shadow-none">
                <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                  {f.q}<span className="ml-4 text-ink-3 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="card px-6 py-12 text-center sm:px-12" style={{ background: "linear-gradient(135deg,var(--brand-soft),var(--surface))" }}>
            <h2 className="text-3xl font-bold tracking-tight">Your next job should find you.</h2>
            <p className="mx-auto mt-3 max-w-md text-ink-2">Set it up in two minutes. Tomorrow morning your first matches arrive in your inbox.</p>
            <Link href="/signup" className="btn btn-primary mt-7 h-12 px-7 text-base">Create free account <ArrowRight size={18} /></Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
