"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteAccount() {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true); setError("");
    const res = await fetch("/api/account/delete", { method: "POST" });
    if (res.ok) { router.replace("/"); router.refresh(); return; }
    setBusy(false); setError("Could not delete your account. Please try again.");
  }

  if (!confirm) return <button className="btn btn-ghost btn-sm !text-bad" onClick={() => setConfirm(true)}>Delete my account</button>;
  return (
    <div className="space-y-3 rounded-xl border border-bad/40 bg-warn-soft p-4">
      <p className="text-sm font-semibold text-bad">This permanently deletes your account, preferences and saved jobs. It cannot be undone.</p>
      <div className="flex gap-2">
        <button className="btn btn-sm" style={{ background: "var(--bad)", color: "#fff" }} onClick={remove} disabled={busy}>{busy ? "Deleting…" : "Yes, delete everything"}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(false)} disabled={busy}>Cancel</button>
      </div>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
    </div>
  );
}
