import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";

export const metadata: Metadata = { title: "Unsubscribed" };

export default async function Unsubscribed({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-lg px-4 py-24 text-center">
        <p className="text-5xl">{error ? "⚠️" : "✅"}</p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight">{error ? "That link didn't work" : "You're unsubscribed"}</h1>
        <p className="mt-3 text-ink-2">
          {error ? "The link may be old or incomplete. You can turn off daily emails yourself in Settings." : "We won't email you jobs any more. You can turn daily emails back on any time in Settings."}
        </p>
        <Link href="/settings" className="btn btn-primary mt-8">Go to Settings</Link>
      </main>
    </>
  );
}
