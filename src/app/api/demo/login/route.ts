import { NextResponse, type NextRequest } from "next/server";
import { DEMO_CODE, demoEnabled } from "@/lib/demo";

export async function POST(req: NextRequest) {
  if (!demoEnabled()) return NextResponse.json({ error: "Not available" }, { status: 404 });
  const { email, code } = (await req.json().catch(() => ({}))) as { email?: string; code?: string };
  if (!email || !/^\S+@\S+\.\S+$/.test(email) || code !== DEMO_CODE) {
    return NextResponse.json({ error: "That code isn't right." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  const opts = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 8 };
  res.cookies.set("jp_demo", "1", opts);
  res.cookies.set("jp_demo_email", encodeURIComponent(email.trim().toLowerCase()), opts);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  for (const c of ["jp_demo", "jp_demo_email", "jp_demo_onboarded", "jp_demo_name"]) res.cookies.delete(c);
  return res;
}
