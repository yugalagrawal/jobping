"use client";
import { useState } from "react";

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    const res = await fetch("/api/waitlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const body = await res.json().catch(() => ({}));
    if (res.ok) setState("done");
    else { setState("error"); setMsg(body.error ?? "Something went wrong."); }
  }

  if (state === "done") return <p className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-semibold text-ok">You&apos;re on the list. We&apos;ll email you when Premium opens.</p>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <input className="input" type="email" required placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
      <button className="btn btn-primary" disabled={state === "busy"}>{state === "busy" ? "Saving…" : "Join waitlist"}</button>
      {state === "error" && <p role="alert" className="text-sm text-bad sm:hidden">{msg}</p>}
    </form>
  );
}
