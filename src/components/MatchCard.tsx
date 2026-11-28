"use client";
import { Bookmark, ExternalLink, EyeOff, MapPin } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { SOURCE_LABEL } from "@/lib/sources";

export interface MatchRow {
  job_id: string; status: string; created_at: string;
  jobs: { title: string; company: string; location: string | null; url: string; source: string; remote: boolean; posted_at: string | null };
}

const ago = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

export function MatchCard({ m, userId }: { m: MatchRow; userId: string }) {
  const [status, setStatus] = useState(m.status);
  const j = m.jobs;
  async function set(s: string) {
    setStatus(s);
    await createClient().from("matches").update({ status: s }).eq("user_id", userId).eq("job_id", m.job_id);
  }
  if (status === "dismissed") return null;
  return (
    <article className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-bold leading-snug">{j.title}</h3>
        <p className="mt-0.5 text-ink-2">{j.company}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-3">
          <span className="inline-flex items-center gap-1"><MapPin size={14} />{(j.location || (j.remote ? "Remote" : "—")).slice(0, 60)}</span>
          <span>{SOURCE_LABEL[j.source] ?? j.source}</span>
          <span>Found {ago(m.created_at)}</span>
          {status === "saved" && <span className="badge">Saved</span>}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button className="btn btn-ghost btn-sm !px-3" aria-label={status === "saved" ? "Unsave" : "Save"} onClick={() => set(status === "saved" ? "new" : "saved")} data-on={status === "saved"}>
          <Bookmark size={16} fill={status === "saved" ? "currentColor" : "none"} />
        </button>
        <button className="btn btn-ghost btn-sm !px-3" aria-label="Hide" onClick={() => set("dismissed")}><EyeOff size={16} /></button>
        <a className="btn btn-primary btn-sm" href={j.url} target="_blank" rel="noopener noreferrer">Apply <ExternalLink size={14} /></a>
      </div>
    </article>
  );
}
