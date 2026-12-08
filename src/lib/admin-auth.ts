import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Passkey protection for the admin dashboard. Everything here runs on the server only.
 * The passkey lives in the ADMIN_PASSKEY environment variable: it is never in the code, the page or the browser.
 * If ADMIN_PASSKEY is not set, nobody can get in.
 */
export const ADMIN_COOKIE = "jp_admin";
export const ADMIN_TTL_MS = 8 * 3_600_000;

const sha = (s: string) => createHash("sha256").update(s).digest();
const sessionKey = () => sha(`admin-session:${process.env.ADMIN_PASSKEY ?? ""}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`);

export function passkeyOk(input: string): boolean {
  const real = process.env.ADMIN_PASSKEY;
  if (!real) return false;
  return timingSafeEqual(sha(input), sha(real)); // fixed-length hashes, constant-time compare
}

/** A signed, expiring token for the cookie. Cannot be forged without the server secrets. */
export function makeToken(): string {
  const exp = String(Date.now() + ADMIN_TTL_MS);
  return `${exp}.${createHmac("sha256", sessionKey()).update(exp).digest("hex")}`;
}

export function tokenOk(token: string | undefined): boolean {
  if (!token || !process.env.ADMIN_PASSKEY) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  const good = createHmac("sha256", sessionKey()).update(exp).digest("hex");
  return sig.length === good.length && timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}

/* Brute-force guard: 5 wrong tries from one address, or 40 anywhere, lock sign-in for 15 minutes.
   Kept in memory, so it resets if the server restarts. A longer passkey is the stronger protection. */
const WINDOW_MS = 15 * 60_000;
const byIp = new Map<string, { n: number; first: number }>();
let global = { n: 0, first: 0 };
const fresh = (e: { first: number }) => Date.now() - e.first < WINDOW_MS;

export function lockedOut(ip: string): boolean {
  const e = byIp.get(ip);
  return (!!e && fresh(e) && e.n >= 5) || (fresh(global) && global.n >= 40);
}
export function recordFailure(ip: string) {
  const e = byIp.get(ip);
  byIp.set(ip, e && fresh(e) ? { n: e.n + 1, first: e.first } : { n: 1, first: Date.now() });
  global = fresh(global) ? { n: global.n + 1, first: global.first } : { n: 1, first: Date.now() };
}
export function clearFailures(ip: string) { byIp.delete(ip); }
