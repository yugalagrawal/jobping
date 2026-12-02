import Link from "next/link";
import { ArrowRight, BellRing, ChevronDown, Globe2, Link2, ListFilter, Mail, Radar, Zap } from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroInbox } from "@/components/HeroInbox";
import { LogoMarquee } from "@/components/LogoMarquee";
import { AUTO_SOURCES, SEARCH_PORTALS } from "@/lib/sources";

const STEPS = [
  { icon: ListFilter, title: "Tell us what you want", body: "Job titles, location, remote or office, seniority and the salary you expect. Two minutes, once." },
  { icon: Mail, title: "Pick your email time", body: "Choose the hour you want your jobs, like 8 AM. No app to install and no password to remember." },
  { icon: BellRing, title: "Wake up to matches", body: "Every morning we scan our sources and send only new jobs that fit, each with a direct apply link." },
];

const FAQ = [
  { e: "🙋", q: "Do you apply to jobs for me?", a: "No. We find the jobs and send you the link. You apply yourself, so you decide what goes out in your name." },
  { e: "🎯", q: "Which jobs will I get?", a: "Only the ones that match what you told us: your job title, city, remote or office, and experience. Nothing random." },
  { e: "⏰", q: "When does my email come?", a: "Every day at the time you pick. If there's nothing new for you, we don't email you." },
  { e: "🔗", q: "What about LinkedIn and Naukri?", a: "They don't let others copy their jobs. So we open their search for you, with your job and city already filled in." },
  { e: "🆓", q: "Is it free?", a: "Yes. Start free, no card needed." },
  { e: "🔒", q: "Is my data safe?", a: "We keep only your email and your job preferences. We never sell them, and you can delete everything from Settings any time." },
];

export default function Home() {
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
                {/* Plain anchor on purpose: Next's Link does not re-scroll when the hash is already in the URL. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a href="/#how" className="btn btn-ghost h-12 px-6 text-base">See how it works</a>
              </div>
              <p className="mt-4 text-sm text-ink-3">Free to start. No credit card.</p>
            </div>

            <div className="rise [animation-delay:120ms]"><HeroInbox /></div>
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

        <section id="sources" className="scroll-mt-20 overflow-hidden py-20">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <span className="badge badge-ok"><Radar size={13} /> Always searching</span>
            <h2 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">We search the <span className="gradient-text">whole internet</span> for your next job</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-ink-2">Company hiring pages, remote job boards and every big portal. Checked for you, every single day.</p>
          </div>

          <div className="mt-14">
            <div className="mx-auto mb-6 flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 text-center">
              <p className="inline-flex items-center gap-2.5 text-lg font-bold">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-ok-soft text-ok"><Zap size={16} /></span>
                Auto results
              </p>
              <span className="text-ink-3">+</span>
              <p className="inline-flex items-center gap-2.5 text-lg font-bold">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-brand"><Link2 size={16} /></span>
                Search links
              </p>
            </div>
            <div className="space-y-3">
              <LogoMarquee items={AUTO_SOURCES} />
              <LogoMarquee items={SEARCH_PORTALS} reverse seconds={34} />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Quick answers</h2>
          <div className="mt-10 grid items-start gap-3 md:grid-cols-2">
            {[FAQ.slice(0, 3), FAQ.slice(3)].map((col, i) => (
              <div key={i} className="space-y-3">
                {col.map((f) => (
                  <details key={f.q} className="faq card group transition-colors hover:border-brand/40 open:border-brand/40">
                    <summary className="flex cursor-pointer list-none items-center gap-3.5 p-4 sm:p-5">
                      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl">{f.e}</span>
                      <span className="flex-1 font-semibold leading-snug">{f.q}</span>
                      <ChevronDown size={20} className="shrink-0 text-ink-3 transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    <p className="faq-answer px-5 pb-5 pl-[4.25rem] leading-relaxed text-ink-2 sm:pl-[4.6rem]">{f.a}</p>
                  </details>
                ))}
              </div>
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
