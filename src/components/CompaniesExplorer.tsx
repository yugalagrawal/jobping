"use client";
import { ArrowRight, ChevronDown, SearchX, Search, SlidersHorizontal, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { KIND_LABEL, SIZE_LABEL, type Company, type Flag, type Kind, type Region, type Size } from "@/data/companies";
import { CompanyLogo } from "@/components/CompanyLogo";

const KIND_EMOJI: Record<Kind, string> = { startup: "🚀", scaleup: "📈", mnc: "🌐", enterprise: "🏢" };
const FLAG_INFO: Record<Flag, { emoji: string; label: string; tone: string }> = {
  p: { emoji: "💰", label: "Top pay", tone: "bg-ok-soft text-ok" },
  w: { emoji: "🧘", label: "Work-life balance", tone: "bg-brand-soft text-brand" },
  h: { emoji: "🔥", label: "Hiring actively", tone: "bg-warn-soft text-warn" },
};
const MEDAL = ["🥇", "🥈", "🥉"];
type Sort = "rank" | "name" | "roles";

function careersLink(c: Company) {
  if (!c.ats) return { href: `https://www.google.com/search?q=${encodeURIComponent(c.name + " careers")}`, label: "Careers page" };
  const [ats, slug] = c.ats;
  const base = ats === "greenhouse" ? "https://boards.greenhouse.io/" : ats === "lever" ? "https://jobs.lever.co/" : ats === "smartrecruiters" ? "https://jobs.smartrecruiters.com/" : "https://jobs.ashbyhq.com/";
  return { href: base + slug, label: "View jobs" };
}

function Chip({ on, onClick, children, count }: { on: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button type="button" className="chip" data-on={on} onClick={onClick} aria-pressed={on}>
      {children}
      {count !== undefined && <span className="text-xs opacity-60">{count}</span>}
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2.5 text-[13px] font-bold uppercase tracking-wide text-ink-3">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function CompaniesExplorer({ companies, counts }: { companies: Company[]; counts: Record<string, number> }) {
  // Filters start from the web address, so a filtered view can be shared or bookmarked.
  const params = useSearchParams();
  const pick = <T extends string>(k: string, valid: string[]) => (params.get(k)?.split(",").filter((x) => valid.includes(x)) ?? []) as T[];
  const [q, setQ] = useState(() => params.get("q") ?? "");
  const [region, setRegion] = useState<Region | "all">(() => { const r = params.get("where"); return r === "india" || r === "global" ? r : "all"; });
  const [kinds, setKinds] = useState<Kind[]>(() => pick<Kind>("type", Object.keys(KIND_LABEL)));
  const [sizes, setSizes] = useState<Size[]>(() => pick<Size>("size", Object.keys(SIZE_LABEL)));
  const [flags, setFlags] = useState<Flag[]>(() => pick<Flag>("for", ["p", "w", "h"]));
  const [sort, setSort] = useState<Sort>(() => { const v = params.get("sort"); return v === "name" || v === "roles" ? v : "rank"; });
  const [sheet, setSheet] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (region !== "all") p.set("where", region);
    if (kinds.length) p.set("type", kinds.join(","));
    if (sizes.length) p.set("size", sizes.join(","));
    if (flags.length) p.set("for", flags.join(","));
    if (sort !== "rank") p.set("sort", sort);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [q, region, kinds, sizes, flags, sort]);

  // "/" jumps to search, like most good directories.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) { e.preventDefault(); searchRef.current?.focus(); }
      if (e.key === "Escape") setSheet(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = sheet ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sheet]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = companies.filter((c) =>
      (region === "all" || c.region === region) &&
      (!kinds.length || kinds.includes(c.kind)) &&
      (!sizes.length || sizes.includes(c.size)) &&
      (!flags.length || flags.every((f) => c.flags.includes(f))) &&
      (!t || c.name.toLowerCase().includes(t) || c.sector.toLowerCase().includes(t) || c.line.toLowerCase().includes(t)),
    );
    if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "roles") return [...list].sort((a, b) => (counts[b.name] ?? -1) - (counts[a.name] ?? -1) || a.rank - b.rank);
    return list;
  }, [companies, q, region, kinds, sizes, flags, sort, counts]);

  const toggle = <T,>(arr: T[], set: (v: T[]) => void, v: T) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const n = (f: (c: Company) => boolean) => companies.filter(f).length;
  const activeCount = (region !== "all" ? 1 : 0) + kinds.length + sizes.length + flags.length;
  const clearAll = useCallback(() => { setQ(""); setRegion("all"); setKinds([]); setSizes([]); setFlags([]); }, []);

  const kindOpts = (Object.keys(KIND_LABEL) as Kind[]).map((k) => [k, n((c) => c.kind === k)] as const).filter(([, c]) => c > 0);
  const sizeOpts = (Object.keys(SIZE_LABEL) as Size[]).map((k) => [k, n((c) => c.size === k)] as const).filter(([, c]) => c > 0);
  const flagOpts = (["p", "w", "h"] as Flag[]).map((k) => [k, n((c) => c.flags.includes(k))] as const).filter(([, c]) => c > 0);

  const filters = (
    <div className="space-y-6">
      <Group title="Where">
        {([["all", "🌍 All", companies.length], ["india", "🇮🇳 India", n((c) => c.region === "india")], ["global", "🌐 Global", n((c) => c.region === "global")]] as const).map(([id, label, c]) => (
          <Chip key={id} on={region === id} onClick={() => setRegion(id)} count={c}>{label}</Chip>
        ))}
      </Group>
      <Group title="Company type">
        {kindOpts.map(([k, c]) => <Chip key={k} on={kinds.includes(k)} onClick={() => toggle(kinds, setKinds, k)} count={c}>{KIND_EMOJI[k]} {KIND_LABEL[k]}</Chip>)}
      </Group>
      <Group title="Team size">
        {sizeOpts.map(([k, c]) => <Chip key={k} on={sizes.includes(k)} onClick={() => toggle(sizes, setSizes, k)} count={c}>{SIZE_LABEL[k]}</Chip>)}
      </Group>
      <Group title="Known for">
        {flagOpts.map(([k, c]) => <Chip key={k} on={flags.includes(k)} onClick={() => toggle(flags, setFlags, k)} count={c}>{FLAG_INFO[k].emoji} {FLAG_INFO[k].label}</Chip>)}
      </Group>
    </div>
  );

  const removable: { label: string; off: () => void }[] = [
    ...(region !== "all" ? [{ label: region === "india" ? "🇮🇳 India" : "🌐 Global", off: () => setRegion("all") }] : []),
    ...kinds.map((k) => ({ label: `${KIND_EMOJI[k]} ${KIND_LABEL[k]}`, off: () => toggle(kinds, setKinds, k) })),
    ...sizes.map((k) => ({ label: SIZE_LABEL[k], off: () => toggle(sizes, setSizes, k) })),
    ...flags.map((k) => ({ label: `${FLAG_INFO[k].emoji} ${FLAG_INFO[k].label}`, off: () => toggle(flags, setFlags, k) })),
  ];

  return (
    <div className="lg:grid lg:grid-cols-[290px_1fr] lg:items-start lg:gap-8">
      {/* Filters: always visible on desktop, a slide-up sheet on phones */}
      <aside className={sheet ? "fixed inset-0 z-50 flex items-end bg-black/45 lg:static lg:z-auto lg:block lg:bg-transparent" : "hidden lg:block"} onClick={() => setSheet(false)}>
        <div className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-surface p-6 shadow-2xl lg:sticky lg:top-24 lg:max-h-none lg:rounded-2xl lg:border lg:border-line lg:p-5 lg:shadow-[var(--shadow)]" onClick={(e) => e.stopPropagation()}>
          <div className="mb-5 flex items-center justify-between">
            <p className="flex items-center gap-2 text-lg font-bold"><SlidersHorizontal size={18} /> Filters</p>
            <div className="flex items-center gap-3">
              {activeCount > 0 && <button className="text-sm font-semibold text-brand" onClick={clearAll}>Clear all</button>}
              <button className="grid h-9 w-9 place-items-center rounded-full bg-surface-2 lg:hidden" onClick={() => setSheet(false)} aria-label="Close filters"><X size={18} /></button>
            </div>
          </div>
          {filters}
          <button className="btn btn-primary mt-6 w-full lg:hidden" onClick={() => setSheet(false)}>Show {shown.length} companies</button>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
            <input ref={searchRef} className="input !h-12 !rounded-2xl !pl-11 !pr-12" placeholder="Search a company or sector, like fintech" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search companies" />
            {q ? (
              <button className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-surface-2 text-ink-2" onClick={() => setQ("")} aria-label="Clear search"><X size={14} /></button>
            ) : (
              <kbd className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-surface-2 px-2 py-0.5 text-xs font-semibold text-ink-3 sm:block">/</kbd>
            )}
          </div>
          <button className="btn btn-ghost !h-12 !rounded-2xl lg:hidden" onClick={() => setSheet(true)}>
            <SlidersHorizontal size={18} /> Filters{activeCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs font-bold text-brand-ink">{activeCount}</span>}
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3" role="status" aria-live="polite">
          <p className="text-sm text-ink-2">Showing <b className="text-ink">{shown.length}</b> of {companies.length} companies</p>
          <label className="relative inline-flex items-center gap-2 text-sm text-ink-2">
            Sort
            <span className="relative">
              <select className="input !h-9 !w-auto appearance-none !rounded-xl !pl-3 !pr-8 text-sm font-semibold" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="rank">Top ranked</option>
                <option value="roles">Most open jobs</option>
                <option value="name">A to Z</option>
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
            </span>
          </label>
        </div>

        {removable.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {removable.map((r) => (
              <button key={r.label} onClick={r.off} className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-sm font-semibold text-brand">
                {r.label} <X size={13} />
              </button>
            ))}
          </div>
        )}

        {shown.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-12 text-center">
            <SearchX className="mx-auto text-ink-3" size={36} />
            <p className="mt-3 text-lg font-bold">No companies match that</p>
            <p className="mt-1 text-ink-2">Try fewer filters or a different word.</p>
            <button className="btn btn-primary btn-sm mt-5" onClick={clearAll}>Clear everything</button>
          </div>
        ) : (
          <ol className="mt-5 grid gap-4 md:grid-cols-2">
            {shown.map((c, i) => {
              const link = careersLink(c);
              const open = counts[c.name];
              return (
                <li key={c.name} className="company-card group relative flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-brand/40 hover:shadow-[var(--shadow)]" style={{ animationDelay: `${Math.min(i, 10) * 35}ms` }}>
                  <div className="flex items-start gap-4">
                    <CompanyLogo name={c.name} size={56} />
                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3 className="truncate text-[18px] font-bold leading-tight">{c.name}</h3>
                      <p className="mt-0.5 text-sm text-ink-3">{c.sector} · {c.region === "india" ? "India" : "Global"}</p>
                    </div>
                    <span className="shrink-0 pt-0.5 text-sm font-bold text-ink-3" title={`Rank ${c.rank}`}>{c.rank <= 3 ? <span className="text-xl">{MEDAL[c.rank - 1]}</span> : `#${c.rank}`}</span>
                  </div>
                  <p className="mt-3.5 leading-relaxed text-ink-2">{c.line}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[13px] font-medium text-ink-2">{KIND_EMOJI[c.kind]} {KIND_LABEL[c.kind]}</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[13px] font-medium text-ink-2">👥 {SIZE_LABEL[c.size]} people</span>
                    {c.flags.map((f) => <span key={f} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold ${FLAG_INFO[f].tone}`}>{FLAG_INFO[f].emoji} {FLAG_INFO[f].label}</span>)}
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
                    {typeof open === "number" && open > 0 ? (
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-ok"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-50" /><span className="relative h-2 w-2 rounded-full bg-ok" /></span>{open} open {open === 1 ? "job" : "jobs"}</span>
                    ) : <span className="text-sm text-ink-3">See their careers page</span>}
                    <a href={link.href} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm group/btn">{link.label} <ArrowRight size={15} className="transition-transform group-hover/btn:translate-x-0.5" /></a>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
