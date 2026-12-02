"use client";
import { ExternalLink } from "lucide-react";
import { useMemo } from "react";
import { portalSearchLinks } from "@/lib/sources";

/** One tap opens each big portal with the user's own saved search (first title, first city) already filled in. */
export function PortalSearch({ titles, cities }: { titles: string[]; cities: string[] }) {
  const title = titles[0] || "jobs";
  const city = cities.filter(Boolean)[0] || "India";
  const links = useMemo(() => portalSearchLinks(title, city), [title, city]);

  return (
    <section className="rounded-2xl border border-brand/20 px-4 py-3 sm:px-5" style={{ background: "linear-gradient(135deg, var(--brand-soft), var(--surface) 70%)" }}>
      <p className="mb-2 text-sm font-bold text-ink">Search the big portals <span className="font-medium text-ink-2">· your search, one tap</span></p>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 sm:flex-wrap sm:overflow-visible">
        {links.map((l) => (
          <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer" className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 text-[13px] font-semibold shadow-sm transition-all hover:border-brand/50 active:scale-95">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.logo} alt="" width={18} height={18} className="h-[18px] w-[18px] rounded-sm object-contain" />
            {l.name}
            <ExternalLink size={11} className="text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
          </a>
        ))}
      </div>
    </section>
  );
}
