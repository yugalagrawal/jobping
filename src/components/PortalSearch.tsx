"use client";
import { ChevronDown, ExternalLink, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { portalSearchLinks } from "@/lib/sources";

/** One tap opens each big portal with the user's own search already filled in. */
export function PortalSearch({ titles, cities }: { titles: string[]; cities: string[] }) {
  const jobs = titles.length ? titles : ["jobs"];
  const places = [...cities.filter(Boolean), "India"].filter((c, i, a) => a.indexOf(c) === i);
  const [title, setTitle] = useState(jobs[0]);
  const [city, setCity] = useState(places[0]);
  const links = useMemo(() => portalSearchLinks(title, city), [title, city]);

  const select = (value: string, set: (v: string) => void, options: string[], label: string) => (
    <span className="relative inline-block">
      <select aria-label={label} value={value} onChange={(e) => set(e.target.value)} className="max-w-[11rem] appearance-none truncate rounded-xl border border-brand/30 bg-surface py-1.5 pl-3 pr-8 text-[15px] font-bold text-brand outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 sm:max-w-none">
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-brand" />
    </span>
  );

  return (
    <section className="overflow-hidden rounded-3xl border border-brand/20 p-5 sm:p-7" style={{ background: "linear-gradient(135deg, var(--brand-soft), var(--surface) 70%)" }}>
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-ink"><Sparkles size={19} /></span>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">More jobs for you, one tap</h2>
          <p className="mt-1 text-[15px] text-ink-2">Same search, on every big portal. Tap one and it opens with your search ready.</p>
        </div>
      </div>

      <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-2 text-[15px] text-ink-2">
        Showing
        {select(title, setTitle, jobs, "Job to search for")}
        in
        {select(city, setCity, places, "City to search in")}
      </p>

      <div className="mt-4 grid grid-cols-4 gap-2.5 sm:gap-3">
        {links.map((l) => (
          <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer" className="group relative flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface px-1 py-3 text-center shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-[var(--shadow)] active:scale-95 sm:gap-2 sm:py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.logo} alt="" width={36} height={36} className="h-8 w-8 rounded-md object-contain sm:h-9 sm:w-9" />
            <span className="max-w-full truncate text-[11.5px] font-semibold sm:text-sm">{l.name}</span>
            <ExternalLink size={11} className="absolute right-1.5 top-1.5 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
          </a>
        ))}
      </div>
    </section>
  );
}
