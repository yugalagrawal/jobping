import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// 1x1 transparent GIF
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The invisible image in each email. Loading it records that the email was opened. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/o/[id]">) {
  const { id } = await ctx.params;
  if (UUID.test(id)) {
    try {
      const db = createAdminClient();
      const { data } = await db.from("email_log").select("opened_at, open_count").eq("id", id).maybeSingle();
      if (data) await db.from("email_log").update({ opened_at: data.opened_at ?? new Date().toISOString(), open_count: (data.open_count ?? 0) + 1 }).eq("id", id);
    } catch { /* never break the image */ }
  }
  return new Response(PIXEL, { headers: { "Content-Type": "image/gif", "Cache-Control": "no-store, max-age=0" } });
}
