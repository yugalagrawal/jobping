import type { Metadata } from "next";
import { Suspense } from "react";
import { RefreshCw } from "lucide-react";
import { CompaniesExplorer } from "@/components/CompaniesExplorer";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav } from "@/components/SiteNav";
import { COMPANIES_TOP100, LIST_REVIEWED } from "@/data/companies";
import openRoles from "@/data/open-roles.json";

export const metadata: Metadata = {
  title: "Top 100 companies to apply to",
  description: "A hand-picked list of 100 companies in India and worldwide with strong pay, good work-life balance or active hiring. Updated every week.",
};

function weekOf(iso: string) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // back to Monday
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export default function Companies() {
  return (
    <>
      <SiteNav />
      <header className="hero-glow border-b border-line">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-14 text-center sm:px-6 sm:pt-20">
          <span className="badge"><RefreshCw size={12} /> Updated every week · Week of {weekOf(LIST_REVIEWED)}</span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-6xl">
            Top 100 companies <span className="gradient-text">to apply to</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-ink-2">
            Great pay, good work-life balance and real hiring. Hand-picked in India and worldwide, so you know where to apply first.
          </p>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Suspense fallback={<div className="h-96" />}>
          <CompaniesExplorer companies={COMPANIES_TOP100} counts={openRoles.counts} />
        </Suspense>
        <p className="mx-auto mt-14 max-w-2xl text-center text-xs leading-relaxed text-ink-3">
          Our picks, based on public information. Team size is an approximate range, and pay and culture vary by team and role.
          Check recent reviews and the job itself before applying. Open-job counts refresh weekly.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
