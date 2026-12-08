import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, ADMIN_TTL_MS, clearFailures, lockedOut, makeToken, passkeyOk, recordFailure } from "@/lib/admin-auth";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (lockedOut(ip)) return NextResponse.json({ error: "Too many tries. Try again in 15 minutes." }, { status: 429 });
  const { passkey } = (await req.json().catch(() => ({}))) as { passkey?: string };
  if (typeof passkey !== "string" || passkey.length > 64 || !passkeyOk(passkey)) {
    recordFailure(ip);
    await wait(800); // slows guessing down
    return NextResponse.json({ error: "Wrong passkey." }, { status: 401 });
  }
  clearFailures(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, makeToken(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: ADMIN_TTL_MS / 1000 });
  return res;
}
