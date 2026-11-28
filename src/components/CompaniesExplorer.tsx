"use client";
import { ArrowUpRight, Briefcase, Search, Sparkles, Users, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { KIND_LABEL, REVENUE_LABEL, SIZE_LABEL, type Company, type Flag, type Kind, type Region, type Revenue, type Size } from "@/data/companies";

const FLAG_LABEL: Record<Flag, string> = { p: "Top pay", w: "Good work-life balance", h: "Hiring actively" };
const REGIONS: [Region | "all", string][] = [["all", "All"], ["india", "India"], ["global", "Global"]];

function Group<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string, number][]; value: T[]; onChange: (v: T[]) => void }) {
  if (options.length === 0) return null;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <span className="w-28 shrink-0 text-sm font-semibold text-ink-2">{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map(([id, text, n]) => (
          <button key={id} type="button" className="chip !py-1" data-on={value.includes(id)} onClick={() => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])}>{text} <span className="text-xs opacity-60">{n}</span></button>
        ))}
      </div>
    </div>
  );
}

const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

function careersLink(c: Company) {
  if (!c.ats) return { href: `https://www.google.com/search?q=${encodeURIComponent(c.name + " careers")}`, label: "Find careers page" };
  const [ats, slug] = c.ats;
  const base = ats === "greenhouse" ? "https://boards.greenhouse.io/" : ats === "lever" ? "https://jobs.lever.co/" : "https://jobs.ashbyhq.com/";
  return { href: base + slug, label: "View open jobs" };
}

export function CompaniesExplorer({ companies, counts }: { companies: Company[]; counts: Record<string, number> }) {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState<Region | "all">("all");
  const [kinds, setKinds] = useState<Kind[]>([]);
  const [sizes, setSizes] = useState<Size[]>([]);
  const [revs, setRevs] = useState<Revenue[]>([]);
  const [flags, setFlags] = useState<Flag[]>([]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return companies.filter((c) =>
      (region === "all" || c.region === region) &&
      (!kinds.length || kinds.includes(c.kind)) &&
      (!sizes.length || sizes.includes(c.size)) &&
      (!revs.length || revs.includes(c.revenue)) &&
      (!flags.length || flags.every((f) => c.flags.includes(f))) &&
      (!t || c.name.toLowerCase().includes(t) || c.sector.toLowerCase().includes(t) || c.line.toLowerCase().includes(t)),
    );
  }, [companies, q, region, kinds, sizes, revs, flags]);

  // Only offer filter choices that actually match companies, each with its count.
  const opts = <K extends string>(labels: Record<K, string>, has: (c: Company, k: K) => boolean): [K, string, number][] =>
    (Object.keys(labels) as K[]).map((k): [K, string, number] => [k, labels[k], companies.filter((c) => has(c, k)).length]).filter((o) => o[2] > 0);
  const kindOpts = opts<Kind>(KIND_LABEL, (c, k) => c.kind === k);
  const sizeOpts = opts<Size>(SIZE_LABEL, (c, k) => c.size === k);
  const revOpts = opts<Revenue>(REVENUE_LABEL, (c, k) => c.revenue === k);
  const flagOpts = opts<Flag>(FLAG_LABEL, (c, k) => c.flags.includes(k));

  const active = region !== "all" || kinds.length || sizes.length || revs.length || flags.length || q;
  const reset = () => { setQ(""); setRegion("all"); setKinds([]); setSizes([]); setRevs([]); setFlags([]); };

  return (
    <div className="space-y-6">
      <div className="card space-y-4 p-5">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
          <input className="input !pl-10" placeholder="Search companies or sectors, e.g. fintech" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search companies" />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <span className="w-28 shrink-0 text-sm font-semibold text-ink-2">Where</span>
          <div className="flex flex-wrap gap-2">
            {REGIONS.map(([id, text]) => <button key={id} type="button" className="chip !py-1" data-on={region === id} onClick={() => setRegion(id)}>{text}</button>)}
          </div>
        </div>
        <Group label="Company type" value={kinds} onChange={setKinds} options={kindOpts} />
        <Group label="Team size" value={sizes} onChange={setSizes} options={sizeOpts} />
        <Group label="Revenue" value={revs} onChange={setRevs} options={revOpts} />
        <Group label="Known for" value={flags} onChange={setFlags} options={flagOpts} />
      </div>

      <div className="flex items-center justify-between text-sm text-ink-2" role="status" aria-live="polite">
        <span>Showing <b className="text-ink">{shown.length}</b> of {companies.length} companies</span>
        {active ? <button className="font-semibold text-brand" onClick={reset}>Clear filters</button> : null}
      </div>

      {shown.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="text-lg font-semibold">No companies match those filters</p>
          <p className="mt-1 text-ink-2">Try removing a filter or two.</p>
          <button className="btn btn-primary btn-sm mt-5" onClick={reset}>Clear filters</button>
        </div>
      ) : (
        <ol className="grid gap-4 md:grid-cols-2">
          {shown.map((c) => {
            const h = hue(c.name);
            const link = careersLink(c);
            const open = counts[c.name];
            return (
              <li key={c.name} className="card flex flex-col gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-lg font-extrabold" style={{ background: `hsl(${h} 70% 50% / 0.14)`, color: `hsl(${h} 60% 42%)` }}>{c.name[0]}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-bold text-ink-3">#{c.rank}</span>
                      <h3 className="truncate text-[17px] font-bold">{c.name}</h3>
                    </div>
                    <p className="text-sm text-ink-3">{c.sector} · {c.region === "india" ? "India" : "Global"}</p>
                  </div>
                  {typeof open === "number" && open > 0 && <span className="badge badge-ok shrink-0"><Briefcase size={12} /> {open} open</span>}
                </div>
                <p className="leading-relaxed text-ink-2">{c.line}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-3">
                  <span className="inline-flex items-center gap-1.5"><Sparkles size={14} />{KIND_LABEL[c.kind]}</span>
                  <span className="inline-flex items-center gap-1.5"><Users size={14} />{SIZE_LABEL[c.size]} people</span>
                  <span className="inline-flex items-center gap-1.5"><Wallet size={14} />{REVENUE_LABEL[c.revenue]}</span>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {c.flags.map((f) => <span key={f} className={`badge ${f === "h" ? "" : "badge-ok"}`}>{FLAG_LABEL[f]}</span>)}
                  </div>
                  <a href={link.href} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">{link.label} <ArrowUpRight size={14} /></a>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
