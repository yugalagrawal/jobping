import { randomUUID } from "node:crypto";

export type EmailKind = "digest" | "quiet" | "setup" | "first";

export const newEmailId = () => randomUUID();

/** Adds a 1x1 invisible image so we can tell when an email is opened. Many mail apps block images, so opens are a lower bound. */
export function withOpenPixel(html: string, siteUrl: string, id: string) {
  const pixel = `<img src="${siteUrl}/api/o/${id}" width="1" height="1" alt="" style="display:block;border:0;width:1px;height:1px">`;
  return html.includes("</body>") ? html.replace("</body>", `${pixel}</body>`) : html + pixel;
}

/** Records one send. Never throws: logging must not stop an email, and the table may not exist until migration 007 is run. */
export async function logEmail(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: any,
  row: { id: string; userId: string; kind: EmailKind; status: "sent" | "failed"; error?: string; jobs?: number },
) {
  try {
    await db.from("email_log").insert({ id: row.id, user_id: row.userId, kind: row.kind, status: row.status, error: row.error?.slice(0, 300) ?? null, jobs_count: row.jobs ?? null });
  } catch { /* ignore */ }
}
