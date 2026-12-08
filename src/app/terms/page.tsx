import type { Metadata } from "next";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Terms of use" };

export default function Terms() {
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-14 leading-relaxed text-ink-2 sm:px-6 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink">
        <h1 className="text-4xl font-extrabold tracking-tight text-ink">Terms of use</h1>
        <p className="text-sm text-ink-3">Last updated: 22 November 2026</p>
        <h2>The service</h2>
        <p>JobPing collects publicly listed jobs and sends you the ones that match your preferences. We do not employ you, do not recruit on behalf of employers, and do not apply to jobs for you.</p>
        <h2>No guarantees</h2>
        <p>Listings come from third parties and may be incomplete, outdated or closed. We do not guarantee any particular number of matches, any hiring outcome, or that a listing is genuine. Always check the employer yourself before sharing personal information. Never pay money to apply for a job.</p>
        <h2>Your account</h2>
        <p>Keep your login private and give accurate information. You may ask us to delete your account at any time by emailing jobping@yprojects.in. We may suspend accounts that abuse the service.</p>
        <h2>Plans</h2>
        <p>The free plan is free. Paid plans, when offered, will be described clearly before you pay.</p>
        <h2>Changes</h2>
        <p>We may update these terms. If the change is material we will tell you on the website or by email.</p>
      </main>
      <SiteFooter />
    </>
  );
}
