"use client";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SearchNow({ primary }: { primary?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function run() {
    setBusy(true); setMsg("");
    const res = await fetch("/api/search-now", { method: "POST" });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg(body.error ?? "Search failed. Try again.");
    setMsg(body.found ? `Found ${body.found} new job${body.found === 1 ? "" : "s"}.` : body.nearbyFound ? `0 exact matches. Added ${body.nearbyFound} nearby job${body.nearbyFound === 1 ? "" : "s"} that may not match your title exactly.` : "No new matches right now. We'll keep checking every morning.");
    router.refresh();
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button className={`btn ${primary ? "btn-primary" : "btn-ghost"} btn-sm`} onClick={run} disabled={busy}><Search size={16} />{busy ? "Searching… a few seconds" : "Find new jobs"}</button>
      {msg && <span role="status" className="text-sm text-ink-2">{msg}</span>}
    </div>
  );
}
