import type { Metadata } from "next";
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
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="mb-8 space-y-3">
          <span className="badge"><RefreshCw size={12} /> Updated every week · Week of {weekOf(LIST_REVIEWED)}</span>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Top 100 companies to apply to</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-ink-2">
            Hand-picked companies in India and worldwide that pay well, hire often, or are known for a healthy work culture. Filter by type, size and revenue to find where you&apos;d fit.
          </p>
        </div>
        <CompaniesExplorer companies={COMPANIES_TOP100} counts={openRoles.counts} />
        <p className="mt-10 text-center text-xs leading-relaxed text-ink-3">
          Our picks, based on public information. Team size and revenue are approximate bands, and pay and culture vary by team and role.
          Check recent reviews and the job itself before applying. Open-role counts refresh weekly.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
