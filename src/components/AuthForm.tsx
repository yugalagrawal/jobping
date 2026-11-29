"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const DEMO = !process.env.NEXT_PUBLIC_SUPABASE_URL;
// Production deploy before the database is connected: show a clear message instead of a broken login.
const NOT_LIVE = DEMO && process.env.NODE_ENV === "production";
const CODE_LEN = 6;
const RESEND_SECONDS = 60; // matches Supabase's minimum interval between emails to one address

function Form() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/dashboard";
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(Array(CODE_LEN).fill(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);
  const digitsRef = useRef<string[]>(Array(CODE_LEN).fill(""));
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const commit = (d: string[]) => { digitsRef.current = d; setDigits(d); };
  const google = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "1";

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true); setError("");
    if (DEMO) {
      setBusy(false); setStep("code"); setWait(RESEND_SECONDS);
      setTimeout(() => boxes.current[0]?.focus(), 50);
      return;
    }
    const { error } = await createClient().auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) {
      const secs = Number(error.message.match(/after (\d+) seconds?/i)?.[1]);
      const code = (error as { code?: string }).code ?? "";
      if (secs) {
        // Asked again too soon: the earlier code is still valid, so send them to the code screen.
        setStep("code"); setWait(secs); setError("");
        setTimeout(() => boxes.current[0]?.focus(), 50);
      } else if (code === "over_email_send_rate_limit" || /email rate limit/i.test(error.message)) {
        setError("We're sending a lot of codes right now. Please try again in a few minutes.");
      } else if (/rate|too many/i.test(error.message)) {
        setError("Too many attempts. Please wait a minute and try again.");
      } else {
        setError("We couldn't send the code. Check the email address and try again.");
      }
      return;
    }
    setStep("code"); setWait(RESEND_SECONDS); commit(Array(CODE_LEN).fill(""));
    setTimeout(() => boxes.current[0]?.focus(), 50);
  }

  async function verify(code: string) {
    setBusy(true); setError("");
    if (DEMO) {
      const res = await fetch("/api/demo/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code }) });
      if (res.ok) { router.replace(next); router.refresh(); return; }
      setBusy(false); setError("That code isn't right."); commit(Array(CODE_LEN).fill("")); boxes.current[0]?.focus();
      return;
    }
    const { error } = await createClient().auth.verifyOtp({ email: email.trim(), token: code, type: "email" });
    if (error) {
      setBusy(false);
      setError(/expired/i.test(error.message) ? "That code has expired. Send a new one." : "That code isn't right. Check it and try again.");
      commit(Array(CODE_LEN).fill("")); boxes.current[0]?.focus();
      return;
    }
    router.replace(next); router.refresh();
  }

  function setDigit(i: number, v: string) {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) { // paste of the whole code
      const arr = clean.slice(0, CODE_LEN).split("");
      commit([...arr, ...Array(CODE_LEN - arr.length).fill("")]);
      boxes.current[Math.min(arr.length, CODE_LEN - 1)]?.focus();
      if (arr.length === CODE_LEN) verify(arr.join(""));
      return;
    }
    const d = [...digitsRef.current]; d[i] = clean; commit(d);
    if (clean && i < CODE_LEN - 1) boxes.current[i + 1]?.focus();
    if (d.every(Boolean)) verify(d.join(""));
  }

  async function withGoogle() {
    await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
  }

  if (step === "code") {
    return (
      <>
        <button type="button" onClick={() => { setStep("email"); setError(""); }} className="mb-4 inline-flex items-center gap-1 text-sm text-ink-3 hover:text-ink"><ArrowLeft size={15} /> Change email</button>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Check your inbox 📬</h1>
        <p className="mt-3 text-lg text-ink-2">Enter the 6-digit code we sent to <b className="text-ink">{email}</b>.</p>
        {DEMO && <p className="mt-4 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">Demo mode: no email is sent. Use the code <b>123456</b>.</p>}
        <div className="mt-6 flex justify-between gap-2" onPaste={(e) => { e.preventDefault(); setDigit(0, e.clipboardData.getData("text")); }}>
          {digits.map((d, i) => (
            <input
              key={i} ref={(el) => { boxes.current[i] = el; }}
              className="input !h-14 !w-full max-w-[52px] !px-0 text-center text-2xl font-bold"
              inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={i === 0 ? CODE_LEN : 1} aria-label={`Digit ${i + 1}`}
              value={d} disabled={busy}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => { if (e.key === "Backspace" && !digitsRef.current[i] && i > 0) boxes.current[i - 1]?.focus(); }}
            />
          ))}
        </div>
        {error && <p role="alert" className="mt-4 rounded-lg bg-warn-soft px-3 py-2 text-sm text-bad">{error}</p>}
        <button className="btn btn-primary mt-6 w-full" disabled={busy || digits.some((d) => !d)} onClick={() => verify(digits.join(""))}>{busy ? "Checking…" : "Let's go"}</button>
        <p className="mt-5 text-center text-sm text-ink-2">
          Didn&apos;t get it?{" "}
          {wait > 0 ? <span className="text-ink-3">Resend in {wait}s</span> : <button type="button" className="font-semibold text-brand" onClick={() => sendCode()}>Send a new code</button>}
        </p>
        <p className="mt-2 text-center text-xs text-ink-3">Check your spam folder if it doesn&apos;t show up.</p>
      </>
    );
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">Enter your email.<br /><span className="gradient-text">Get jobs.</span></h1>
      <p className="mt-3 text-lg text-ink-2">That&apos;s it. Your first matches are on the way.</p>
      {DEMO && <p className="mt-4 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">Demo mode: any email works, and the code is <b>123456</b>.</p>}
      {google && (
        <>
          <button type="button" onClick={withGoogle} className="btn btn-ghost mt-6 w-full">Continue with Google</button>
          <div className="my-5 flex items-center gap-3 text-xs text-ink-3"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        </>
      )}
      <form onSubmit={sendCode} className={`space-y-4 ${google ? "" : "mt-6"}`}>
        <div className="space-y-1.5">
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" type="email" required autoComplete="email" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {error && <p role="alert" className="rounded-lg bg-warn-soft px-3 py-2 text-sm text-bad">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Get my jobs"} <ArrowRight size={18} /></button>
      </form>
      <p className="mt-5 text-center text-xs text-ink-3">By continuing you agree to our <Link className="underline" href="/terms">Terms</Link> and <Link className="underline" href="/privacy">Privacy Policy</Link>.</p>
    </>
  );
}

export function AuthForm() {
  if (NOT_LIVE) {
    return (
      <div className="text-center">
        <p className="text-5xl">🚧</p>
        <h1 className="mt-4 text-2xl font-extrabold">Accounts open soon</h1>
        <p className="mt-2 text-ink-2">We&apos;re putting the finishing touches on JobPing. Meanwhile, explore the Top 100 companies list.</p>
        <Link href="/companies" className="btn btn-primary mt-6">See Top 100 companies</Link>
      </div>
    );
  }
  return <Suspense><Form /></Suspense>;
}
