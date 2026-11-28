import { NextResponse, type NextRequest } from "next/server";
import { demoEnabled } from "@/lib/demo";

export async function POST(req: NextRequest) {
  if (!demoEnabled()) return NextResponse.json({ error: "Not available" }, { status: 404 });
  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  const res = NextResponse.json({ ok: true });
  const opts = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 8 };
  res.cookies.set("jp_demo_onboarded", "1", opts);
  if (name) res.cookies.set("jp_demo_name", encodeURIComponent(name.slice(0, 60)), opts);
  return res;
}
