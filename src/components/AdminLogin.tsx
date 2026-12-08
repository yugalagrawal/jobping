"use client";
import { Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

/** Passkey form. The passkey is checked on the server; nothing about it is in this file. */
export function AdminLogin() {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passkey: key }) });
    setBusy(false);
    if (res.ok) return router.refresh();
    const body = await res.json().catch(() => ({}));
    setErr(body.error ?? "Something went wrong.");
    setKey("");
  }

  return (
    <div className="mx-auto grid min-h-[70vh] max-w-sm place-items-center px-4">
      <form onSubmit={submit} className="w-full rounded-3xl border border-line bg-surface p-7 text-center shadow-sm">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"><Lock size={26} /></span>
        <h1 className="mt-4 text-xl font-extrabold tracking-tight">Admin access</h1>
        <p className="mt-1 text-sm text-ink-2">Enter the passkey to continue.</p>
        <input className="input mt-5 text-center text-lg tracking-[0.4em]" type="password" inputMode="numeric" autoComplete="off" autoFocus value={key} onChange={(e) => setKey(e.target.value)} aria-label="Passkey" />
        {err && <p role="alert" className="mt-3 text-sm font-semibold text-bad">{err}</p>}
        <button className="btn btn-primary mt-5 w-full" disabled={busy || !key}>{busy ? "Checking…" : "Unlock"}</button>
      </form>
    </div>
  );
}
