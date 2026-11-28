/**
 * Smoke + security checks against the LIVE site and database. Safe to re-run any time:
 *   set -a; . ./.env.local; set +a; npx tsx scripts/smoke.mts
 * It creates one temporary test user and deletes it at the end.
 */
import { createClient } from "@supabase/supabase-js";
import { jobMatches } from "../src/lib/jobs/match.ts";
import { digestEmail, unsubscribeUrl, validUnsubscribe } from "../src/lib/email.ts";
import { normalizePhone } from "../src/lib/phone.ts";

const SITE = process.env.NEXT_PUBLIC_SITE_URL!;
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY!;
let pass = 0;
const failures: string[] = [];
const ok = (name: string, cond: boolean, extra = "") => {
  if (cond) { pass++; console.log(`  ✓ ${name}`); } else { failures.push(name); console.log(`  ✗ ${name} ${extra}`); }
};
const get = (p: string, init?: RequestInit) => fetch(SITE + p, { redirect: "manual", ...init });
const section = (t: string) => console.log(`\n${t}`);

// ---------------------------------------------------------------- pages & APIs
section("Public pages");
for (const p of ["/", "/pricing", "/companies", "/login", "/privacy", "/terms", "/unsubscribed"]) ok(`GET ${p} is 200`, (await get(p)).status === 200);
ok("/signup redirects to /login", (await get("/signup")).headers.get("location")?.endsWith("/login") ?? false);

section("Private pages redirect when logged out");
for (const p of ["/dashboard", "/settings", "/onboarding"]) ok(`${p} -> /login`, (await get(p)).headers.get("location")?.includes("/login") ?? false);

section("APIs reject bad or anonymous requests");
const post = (p: string, body?: unknown, headers: Record<string, string> = {}) =>
  get(p, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body ?? {}) });
ok("search-now needs login (401)", (await post("/api/search-now")).status === 401);
ok("account delete needs login (401)", (await post("/api/account/delete")).status === 401);
ok("telegram connect needs login (401)", (await post("/api/telegram/connect")).status === 401);
ok("telegram webhook rejects wrong secret (401)", (await post("/api/telegram/webhook", {}, { "x-telegram-bot-api-secret-token": "nope" })).status === 401);
ok("waitlist rejects bad email (400)", (await post("/api/waitlist", { email: "nope" })).status === 400);
ok("unsubscribe rejects tampered link", (await get("/api/unsubscribe?u=abc&s=def")).headers.get("location")?.includes("error=1") ?? false);

section("Waitlist saves a real signup, then clean up");
const admin = createClient(URL_, SERVICE, { auth: { persistSession: false } });
const wEmail = `smoke-${Date.now()}@jobping-test.dev`;
const wr = await post("/api/waitlist", { email: wEmail });
ok("waitlist accepts a valid email (200)", wr.status === 200, `got ${wr.status}`);
const { data: wrow } = await admin.from("waitlist").select("email").eq("email", wEmail);
ok("waitlist row is stored", (wrow ?? []).length === 1);
await admin.from("waitlist").delete().eq("email", wEmail);

// ---------------------------------------------------------------- database security
section("Anonymous visitors cannot read or write private data");
const anon = createClient(URL_, ANON, { auth: { persistSession: false } });
for (const t of ["profiles", "preferences", "matches", "jobs", "telegram_links", "telegram_link_tokens", "waitlist"]) {
  const { data } = await anon.from(t).select("*").limit(5);
  ok(`anon sees no rows in ${t}`, !data || data.length === 0);
}
const ins = await anon.from("waitlist").insert({ email: "x@y.dev" });
ok("anon cannot write to waitlist", !!ins.error);

section("A signed-in user is isolated from everyone else");
const { data: real } = await admin.from("profiles").select("id, email, plan").neq("email", "").limit(1).single();
const tEmail = `smoke.${Date.now()}@jobping-test.dev`;
const tPass = `Pw-${crypto.randomUUID()}`;
const { data: made, error: mkErr } = await admin.auth.admin.createUser({ email: tEmail, password: tPass, email_confirm: true });
if (mkErr || !made.user) { failures.push(`could not create test user: ${mkErr?.message}`); } else {
  const tid = made.user.id;
  try {
    const user = createClient(URL_, ANON, { auth: { persistSession: false } });
    const { error: siErr } = await user.auth.signInWithPassword({ email: tEmail, password: tPass });
    ok("test user can sign in", !siErr, siErr?.message);

    const { data: myProfiles } = await user.from("profiles").select("id");
    ok("sees only their own profile", (myProfiles ?? []).length === 1 && myProfiles![0].id === tid);
    const { data: myPrefs } = await user.from("preferences").select("user_id");
    ok("sees only their own preferences", (myPrefs ?? []).length === 1 && myPrefs![0].user_id === tid);
    ok("signup trigger created profile with email", (await admin.from("profiles").select("email").eq("id", tid).single()).data?.email === tEmail);

    const nameUp = await user.from("profiles").update({ full_name: "Smoke Test" }).eq("id", tid);
    ok("can edit own name", !nameUp.error);
    const emailUp = await user.from("profiles").update({ email: "hijack@evil.dev" }).eq("id", tid);
    ok("cannot change own email address", !!emailUp.error);
    const planUp = await user.from("profiles").update({ plan: "premium" }).eq("id", tid);
    ok("cannot upgrade own plan", !!planUp.error);
    const other = await user.from("profiles").update({ full_name: "pwned" }).eq("id", real!.id).select();
    ok("cannot edit someone else's profile", !other.error ? (other.data ?? []).length === 0 : true);
    const otherPref = await user.from("preferences").update({ email_digest: false }).eq("user_id", real!.id).select();
    ok("cannot edit someone else's preferences", !otherPref.error ? (otherPref.data ?? []).length === 0 : true);

    const mine = await user.from("preferences").upsert({ user_id: tid, titles: ["qa engineer"], delivery_hour: 9 }).select();
    ok("can save own preferences", !mine.error && mine.data?.[0]?.delivery_hour === 9, mine.error?.message);
    const badHour = await user.from("preferences").update({ delivery_hour: 99 }).eq("user_id", tid);
    ok("rejects an invalid delivery hour", !!badHour.error);

    for (const t of ["waitlist", "telegram_link_tokens"]) {
      const r = await user.from(t).select("*").limit(1);
      ok(`cannot read ${t}`, !!r.error || (r.data ?? []).length === 0);
    }
    const fake = await user.from("matches").insert({ user_id: real!.id, job_id: "x" });
    ok("cannot insert matches for another user", !!fake.error);
  } finally {
    await admin.auth.admin.deleteUser(tid);
    const gone = await admin.from("profiles").select("id").eq("id", tid);
    ok("test user and their data deleted (cascade)", (gone.data ?? []).length === 0);
  }
}

// ---------------------------------------------------------------- logic
section("Job matching rules");
const base = { titles: ["product manager"], exclude_keywords: ["intern"], locations: ["bangalore"], work_modes: ["hybrid"], levels: [] as string[], sources: ["career_pages"] };
const job = { id: "1", source: "career_pages", company: "Meesho", title: "Senior Product Manager", location: "Bangalore", url: "u", remote: false };
ok("title and city match", jobMatches(job, base));
ok("'PM' finds Product Manager", jobMatches(job, { ...base, titles: ["pm"] }));
ok("excluded word hides the job", !jobMatches({ ...job, title: "Product Manager Intern" }, base));
ok("wrong city is rejected", !jobMatches({ ...job, location: "Pune" }, base));
ok("US-only remote is not offered to remote seekers", !jobMatches({ ...job, location: "United States", remote: false }, { ...base, work_modes: ["remote"] }));
ok("open-to-India remote is offered", jobMatches({ ...job, location: "Anywhere in the World", remote: true }, { ...base, work_modes: ["remote"] }));
ok("seniority filter hides a junior role", !jobMatches({ ...job, title: "Associate Product Manager" }, { ...base, levels: ["senior"] }));
ok("company type filter applies to known companies", !jobMatches(job, { ...base, company_types: ["startup"] } as typeof base));
ok("unknown companies pass company filters", jobMatches({ ...job, company: "RandomCo" }, { ...base, company_types: ["startup"] } as typeof base));

section("Phone numbers");
ok("Indian mobile is normalised", JSON.stringify(normalizePhone("98765 43210")) === JSON.stringify({ ok: true, value: "+919876543210" }));
ok("too-short number is rejected", !normalizePhone("12345").ok);
ok("international number accepted", normalizePhone("+1 415 555 0132").ok);

section("Email content");
const evil = { id: "e", source: "career_pages", company: "A<b>Co", title: "<script>alert(1)</script> PM", location: "X", url: "https://x.test/?a=1&b=2", remote: false };
const mail = digestEmail({ name: "Yugal", jobs: [evil], siteUrl: "https://s.test", unsubscribe: "https://s.test/u", searchLabel: "PM" });
ok("job titles are HTML-escaped", !mail.html.includes("<script>") && mail.html.includes("&lt;script&gt;"));
ok("email has an unsubscribe link", mail.html.includes("https://s.test/u") && mail.text.includes("Unsubscribe: https://s.test/u"));
ok("unsubscribe links verify, tampering fails", validUnsubscribe("abc", new URL(unsubscribeUrl("https://s", "abc")).searchParams.get("s")!) && !validUnsubscribe("abc", "0".repeat(32)));

console.log(`\n${pass} passed, ${failures.length} failed`);
if (failures.length) { console.log("FAILED:\n - " + failures.join("\n - ")); process.exit(1); }
