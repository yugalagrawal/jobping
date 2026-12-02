"use client";
import { Bookmark, ExternalLink, EyeOff, Home, MapPin, Undo2 } from "lucide-react";
import { CompanyLogo } from "@/components/CompanyLogo";
import { createClient } from "@/lib/supabase/client";
import { SOURCE_LABEL } from "@/lib/sources";
import { isFresh } from "@/lib/time";

export interface MatchRow {
  job_id: string; status: string; created_at: string;
  jobs: { title: string; company: string; location: string | null; url: string; source: string; remote: boolean; posted_at: string | null; tags?: string[] | null; min_years?: number | null };
}

/** The day this job reached the user, in India time so server and browser always agree. */
const received = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));

/** Controlled: the board owns each job's status so tabs and counts change instantly with no page reload. */
export function MatchCard({ m, status, onStatus, userId, index = 0, inHiddenTab = false }: { m: MatchRow; status: string; onStatus: (s: string) => void; userId: string; index?: number; inHiddenTab?: boolean }) {
  const j = m.jobs;
  const isNew = isFresh(m.created_at) && status === "new";
  async function set(s: string) {
    const before = status;
    onStatus(s); // instant on screen
    const { error } = await createClient().from("matches").update({ status: s }).eq("user_id", userId).eq("job_id", m.job_id);
    if (error) onStatus(before); // could not save: put it back
  }
  // Hidden jobs leave every tab except "Not for me"; bringing one back removes it from there.
  if (inHiddenTab ? status !== "dismissed" : status === "dismissed") return null;
  const saved = status === "saved";
  return (
    <article className="company-card rounded-2xl border border-line bg-surface p-4 shadow-sm transition-all duration-200 hover:border-brand/40 hover:shadow-[var(--shadow)] sm:p-5" style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}>
      <div className="flex items-start gap-3.5">
        <CompanyLogo name={j.company} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[17px] font-bold leading-snug sm:text-[18px]">{j.title}</h3>
            <button className={`-mr-1 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors ${saved ? "bg-brand-soft text-brand" : "text-ink-3 hover:bg-surface-2"}`} aria-label={saved ? "Remove from saved" : "Save for later"} aria-pressed={saved} onClick={() => set(saved ? "new" : "saved")}>
              <Bookmark size={19} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
          <p className="text-[15px] text-ink-2">{j.company}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[13px]">
            {isNew && <span className="rounded-full bg-ok-soft px-2.5 py-1 font-bold text-ok">✨ New</span>}
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 font-medium text-ink-2"><MapPin size={12} />{(j.location || (j.remote ? "Remote" : "India")).slice(0, 38)}</span>
            {j.remote && <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 font-medium text-ink-2"><Home size={12} />Remote</span>}
            <span className="rounded-full bg-surface-2 px-2.5 py-1 font-medium text-ink-3">{SOURCE_LABEL[j.source] ?? j.source}</span>
            <span className="px-1 text-ink-3">Received {received(m.created_at)}</span>
          </div>
          {(j.min_years || j.tags?.length) ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[13px]" aria-label="Experience and tech stack">
              {j.min_years ? <span className="rounded-full bg-warn-soft px-2.5 py-1 font-semibold text-ink-2">{j.min_years}+ yrs</span> : null}
              {(j.tags ?? []).slice(0, 6).map((t) => <span key={t} className="rounded-full bg-brand-soft px-2.5 py-1 font-semibold text-brand">{t}</span>)}
            </div>
          ) : null}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2.5">
        <a className="btn btn-primary h-11 flex-1 sm:flex-none sm:px-7" href={j.url} target="_blank" rel="noopener noreferrer">Apply now <ExternalLink size={15} /></a>
        {inHiddenTab ? (
          <button className="btn btn-ghost h-11 !px-4 text-ink-2" aria-label="Move this job back to your matches" onClick={() => set("new")}><Undo2 size={17} /><span>Move back</span></button>
        ) : (
          <button className="btn btn-ghost h-11 !px-4 text-ink-2" aria-label="Not interested, hide this job" onClick={() => set("dismissed")}><EyeOff size={17} /><span className="hidden sm:inline">Not for me</span></button>
        )}
      </div>
    </article>
  );
}
