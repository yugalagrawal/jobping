import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { WaitlistForm } from "@/components/WaitlistForm";

export const metadata: Metadata = { title: "Pricing" };

const FREE = ["Daily matches by email, at the time you pick", "Company career pages + 4 remote job boards", "Up to 10 new jobs a day", "Titles, location, remote, seniority filters", "One-tap LinkedIn, Naukri and Indeed searches"];
const PREMIUM = ["Everything in Free", "More sources: Google Jobs, Adzuna India, Jooble", "Up to 30 new jobs a day", "Faster alerts through the day", "Telegram alerts (coming soon)", "Resume score and tips", "Company reviews on every job"];

export default function Pricing() {
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Simple pricing</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-ink-2">Start free and get real matches today. Premium is for people who want wider coverage.</p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="card flex flex-col p-8">
            <p className="font-semibold text-ink-2">Free</p>
            <p className="mt-2 text-5xl font-extrabold">₹0</p>
            <p className="mt-1 text-sm text-ink-3">forever</p>
            <ul className="mt-6 flex-1 space-y-3">
              {FREE.map((f) => <li key={f} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0 text-ok" />{f}</li>)}
            </ul>
            <Link href="/signup" className="btn btn-primary mt-8">Start free</Link>
          </div>
          <div className="card relative flex flex-col p-8" style={{ borderColor: "var(--brand)" }}>
            <span className="badge badge-warn absolute right-6 top-6">Coming soon</span>
            <p className="font-semibold text-brand">Premium</p>
            <p className="mt-2 text-5xl font-extrabold">TBA</p>
            <p className="mt-1 text-sm text-ink-3">Join the waitlist for early-bird pricing</p>
            <ul className="mt-6 flex-1 space-y-3">
              {PREMIUM.map((f) => <li key={f} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0 text-brand" />{f}</li>)}
            </ul>
            <div className="mt-8"><WaitlistForm /></div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
