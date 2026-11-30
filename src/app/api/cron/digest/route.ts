import { runDigest } from "@/lib/digest";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

/** Backup trigger (Vercel Cron) for when GitHub skips its scheduled run. Safe to repeat: nobody is emailed twice a day. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const r = await runDigest();
  return Response.json(r);
}
