import { createHmac, timingSafeEqual } from "node:crypto";
import nodemailer, { type Transporter } from "nodemailer";
import type { Job } from "./jobs/types";
import { SOURCE_LABEL } from "./sources.ts";

/* ---------- Sending: Gmail/any SMTP (free) or Resend (needs a verified domain) ---------- */

const smtpConfigured = () => !!process.env.SMTP_USER && !!process.env.SMTP_PASS;
const resendConfigured = () => !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;
export const emailConfigured = () => smtpConfigured() || resendConfigured();
export const emailProvider = () => (smtpConfigured() ? "smtp" : resendConfigured() ? "resend" : "none");

export interface OutgoingEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl?: string;
}

let smtp: Transporter | null = null;
function smtpTransport() {
  if (!smtp) {
    // SMTP_HOST=json is a test mode that builds the message without sending it.
    smtp = process.env.SMTP_HOST === "json"
      ? nodemailer.createTransport({ jsonTransport: true })
      : nodemailer.createTransport({
          host: process.env.SMTP_HOST || "smtp.gmail.com",
          port: Number(process.env.SMTP_PORT || 465),
          secure: Number(process.env.SMTP_PORT || 465) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
          pool: true,
        });
  }
  return smtp;
}

/** Sends one email. Throws with a readable message if email is not configured or the provider refuses. */
export async function sendEmail(m: OutgoingEmail) {
  // One-click unsubscribe headers, required by Gmail and Yahoo for bulk senders.
  const headers = m.unsubscribeUrl
    ? { "List-Unsubscribe": `<${m.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
    : undefined;

  if (smtpConfigured()) {
    const from = process.env.EMAIL_FROM || `JobPing <${process.env.SMTP_USER}>`;
    await smtpTransport().sendMail({ from, to: m.to, subject: m.subject, html: m.html, text: m.text, headers });
    return;
  }
  if (!resendConfigured()) throw new Error("Email is not configured (set SMTP_USER and SMTP_PASS, or RESEND_API_KEY and EMAIL_FROM)");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Email provider ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/* ---------- Unsubscribe links (signed, so nobody can unsubscribe someone else) ---------- */

const secret = () => process.env.UNSUBSCRIBE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-secret";
const sign = (userId: string) => createHmac("sha256", secret()).update(`unsub:${userId}`).digest("hex").slice(0, 32);

export function unsubscribeUrl(siteUrl: string, userId: string) {
  return `${siteUrl}/api/unsubscribe?u=${encodeURIComponent(userId)}&s=${sign(userId)}`;
}

export function validUnsubscribe(userId: string, sig: string) {
  const a = Buffer.from(sign(userId));
  const b = Buffer.from(sig || "");
  return a.length === b.length && timingSafeEqual(a, b);
}

/* ---------- The daily digest email ---------- */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A job sent in an earlier email, shown at the bottom so people can find it again. */
export interface PastJob { title: string; company: string; location: string | null; url: string }

/** "Jobs we already sent in your past emails" list (up to 5) and the dashboard button. Used at the end of the job email and the nothing-new email. */
function pastBlock(past: PastJob[], siteUrl: string) {
  const list = past.slice(0, 5);
  const items = list.map((p) => `
    <tr><td style="padding:10px 0;border-top:1px solid #f0eee9">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td valign="middle" style="padding-right:12px">
          <div style="font-size:14px;font-weight:700;line-height:1.35;color:#14161f">${esc(p.title)}</div>
          <div style="font-size:13px;color:#7b8096;margin-top:1px">${esc(p.company)}${p.location ? ` · ${esc(p.location.slice(0, 50))}` : ""}</div>
        </td>
        <td valign="middle" align="right" style="white-space:nowrap">
          <a href="${esc(p.url)}" style="display:inline-block;background:#4338ca;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:7px 12px;border-radius:8px">View &amp; apply</a>
        </td>
      </tr></table>
    </td></tr>`).join("");
  const html = `<tr><td style="padding:8px 28px 4px;border-top:1px solid #e7e4de">
    ${list.length ? `<div style="font-size:15px;font-weight:700;color:#14161f;margin:14px 0 4px">Jobs we already sent in your past emails</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>` : ""}
    <a href="${siteUrl}/dashboard" style="display:inline-block;margin:${list.length ? 14 : 16}px 0 16px;background:#ffffff;color:#4338ca;border:2px solid #4338ca;text-decoration:none;font-weight:700;font-size:14px;padding:9px 18px;border-radius:9px">${list.length ? "See all past matches" : "Open my dashboard"}</a>
  </td></tr>`;
  const text = [...(list.length ? ["Jobs we already sent in your past emails:", ...list.map((p) => `- ${p.title}, ${p.company}: ${p.url}`), ""] : []), `${list.length ? "See all past matches" : "Open my dashboard"}: ${siteUrl}/dashboard`];
  return { html, text };
}

const settingsLine = (siteUrl: string) => `<a href="${siteUrl}/settings" style="color:#4338ca">Edit my job alerts</a> · `;

/** One job row inside the email. `nearby` adds a small label so it is clear it may not match exactly. */
function jobRow(j: Job, nearby: boolean) {
  return `
    <tr><td style="padding:16px 0;border-top:1px solid #e7e4de">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td valign="top" style="padding-right:12px">
          ${nearby ? `<div style="display:inline-block;background:#fff3d6;color:#8a5a00;font-size:11px;font-weight:700;padding:2px 8px;border-radius:99px;margin-bottom:6px">NEARBY, NOT AN EXACT MATCH</div>` : ""}
          <div style="font-size:17px;font-weight:700;line-height:1.3;color:#14161f">${esc(j.title)}</div>
          <div style="font-size:15px;color:#4a4f63;margin-top:2px">${esc(j.company)} · ${esc((j.location || "Remote").slice(0, 60))}</div>
          <div style="font-size:13px;color:#7b8096;margin-top:2px">${esc(SOURCE_LABEL[j.source] ?? j.source)}${j.minYears ? ` · ${j.minYears}+ yrs` : ""}</div>
          ${j.tags?.length ? `<div style="margin-top:8px">${j.tags.slice(0, 6).map((t) => `<span style="display:inline-block;background:#eef0ff;color:#4338ca;font-size:12px;font-weight:600;padding:3px 9px;border-radius:99px;margin:0 4px 4px 0">${esc(t)}</span>`).join("")}</div>` : ""}
        </td>
        <td valign="middle" align="right" style="white-space:nowrap">
          <a href="${esc(j.url)}" style="display:inline-block;background:#4338ca;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:9px 14px;border-radius:9px">View &amp; apply</a>
        </td>
      </tr></table>
    </td></tr>`;
}

/**
 * The jobs email. With exact matches it lists them all. With none, it says "0 exact matches" and lists up to 3
 * nearby jobs (pass them as `nearby`) that may not match the job title exactly.
 */
export function digestEmail(opts: { name: string; jobs: Job[]; nearby?: Job[]; siteUrl: string; unsubscribe: string; searchLabel: string; skillsHint?: boolean; past?: PastJob[] }) {
  const { name, jobs, siteUrl, unsubscribe, searchLabel, skillsHint, past = [] } = opts;
  const nearby = jobs.length ? [] : (opts.nearby ?? []);
  const pb = pastBlock(past, siteUrl);
  const first = name.trim().split(/\s+/)[0] || "there";
  const n = jobs.length;
  const m = nearby.length;
  const plural = (k: number, w: string) => `${k} ${w}${k === 1 ? "" : "s"}`;
  const shown = n ? jobs : nearby;
  const subject = n ? `${plural(n, "new " + searchLabel + " job")} for you today` : `0 exact ${searchLabel} matches today, ${plural(m, "nearby job")} to look at`;
  const heading = n ? `Hi ${esc(first)}, ${plural(n, "new job")} for you` : `Hi ${esc(first)}, 0 exact matches today`;
  const intro = n
    ? `Matched to your search for <b>${esc(searchLabel)}</b>.`
    : `No new job matched your search for <b>${esc(searchLabel)}</b> exactly. Here ${m === 1 ? "is 1 nearby job" : `are ${m} nearby jobs`} that may not match your job title exactly, so read them before you apply.`;
  const introText = n
    ? `Hi ${first}, ${plural(n, "new job")} for you (${searchLabel}):`
    : `Hi ${first}, 0 exact matches today for ${searchLabel}. ${m === 1 ? "1 nearby job" : `${m} nearby jobs`} that may not match your job title exactly:`;
  const rows = shown.map((j) => jobRow(j, !n)).join("");

  const html = `<!doctype html><html><body style="margin:0;background:#fbfaf8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e4de;border-radius:16px">
  <tr><td style="padding:28px 28px 8px">
    <div style="font-size:15px;font-weight:700;color:#4338ca">JobPing</div>
    <h1 style="font-size:22px;line-height:1.3;margin:10px 0 4px;color:#14161f">${heading}</h1>
    <p style="font-size:15px;line-height:1.55;color:#4a4f63;margin:0">${intro}</p>
  </td></tr>
  <tr><td style="padding:8px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr>
  ${skillsHint ? `<tr><td style="padding:4px 28px 20px"><div style="background:#eef0ff;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.55;color:#34385a"><b>Want sharper matches?</b> Add your tech stack so you only see jobs that mention it.<br><a href="${siteUrl}/settings" style="display:inline-block;margin-top:8px;color:#4338ca;font-weight:700">Add my tech stack</a></div></td></tr>` : ""}
  ${pb.html}
  <tr><td style="padding:16px 28px 26px;border-top:1px solid #e7e4de;font-size:13px;line-height:1.6;color:#7b8096">
    ${settingsLine(siteUrl)}You get this because you signed up at JobPing. <a href="${unsubscribe}" style="color:#7b8096">Unsubscribe</a>
  </td></tr>
  </table></td></tr></table></body></html>`;

  const text = [
    introText, "",
    ...shown.map((j) => `${n ? "" : "[Nearby] "}${j.title}\n${j.company} · ${j.location || "Remote"}${j.tags?.length ? `\n${j.tags.slice(0, 6).join(", ")}` : ""}\n${j.url}\n`),
    ...(skillsHint ? [`Want sharper matches? Add your tech stack: ${siteUrl}/settings`, ""] : []),
    ...pb.text, "",
    `Edit my job alerts: ${siteUrl}/settings`,
    `Unsubscribe: ${unsubscribe}`,
  ].join("\n");

  return { subject, html, text };
}

/** Reminder for people who signed up but have not finished setup. Styled like the landing page: soft purple hero, an example inbox, two steps, one big button. */
function setupReminder({ first, siteUrl, unsubscribe }: { first: string; siteUrl: string; unsubscribe: string }) {
  const subject = "Finish setting up JobPing to get jobs in your inbox";
  const link = `${siteUrl}/dashboard`;
  const font = "-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif";
  const example = [["G", "Google", "Product Manager", "Bengaluru", "#e8f0fe", "#1a56db"], ["F", "Flipkart", "Senior Product Manager", "Bengaluru", "#fff3d6", "#b7791f"], ["R", "Razorpay", "Product Manager, Growth", "Remote", "#e6f4ea", "#1e7e34"]]
    .map(([l, co, title, loc, bg, fg]) => `
      <tr><td style="padding:0 0 10px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e7e4de;border-radius:14px"><tr>
          <td width="56" valign="middle" style="padding:12px 0 12px 12px"><div style="width:40px;height:40px;line-height:40px;text-align:center;border-radius:10px;background:${bg};color:${fg};font-weight:800;font-size:17px">${l}</div></td>
          <td valign="middle" style="padding:12px 10px">
            <div style="font-size:15px;font-weight:700;color:#14161f;line-height:1.3">${title}</div>
            <div style="font-size:13px;color:#7b8096;margin-top:2px">${co} · ${loc}</div>
          </td>
          <td valign="middle" align="right" style="padding:12px 12px 12px 0;white-space:nowrap"><span style="display:inline-block;background:#4338ca;color:#ffffff;font-weight:600;font-size:12px;padding:7px 11px;border-radius:8px">View &amp; apply</span></td>
        </tr></table>
      </td></tr>`).join("");
  const step = (n: number, title: string, body: string) => `
      <tr><td style="padding:0 0 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td width="48" valign="top"><div style="width:34px;height:34px;line-height:34px;text-align:center;border-radius:50%;background:#eef0ff;color:#4338ca;font-weight:800;font-size:15px">${n}</div></td>
        <td valign="top"><div style="font-size:16px;font-weight:700;color:#14161f;line-height:1.3">${title}</div><div style="font-size:14px;line-height:1.55;color:#4a4f63;margin-top:2px">${body}</div></td>
      </tr></table></td></tr>`;
  const button = `<a href="${link}" style="display:inline-block;background:#4338ca;background-image:linear-gradient(135deg,#4338ca,#6d5ef0);color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;padding:15px 30px;border-radius:12px">Finish setting up &rarr;</a>`;
  const html = `<!doctype html><html><body style="margin:0;background:#f4f2fb;font-family:${font}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff;border-radius:22px;overflow:hidden;border:1px solid #e3def5">
  <tr><td style="background:#efecff;background-image:linear-gradient(160deg,#e9e5ff,#fbf1f8);padding:30px 30px 34px">
    <div style="font-size:19px;font-weight:800;color:#4338ca;letter-spacing:-0.3px">&#9992;&#65039; JobPing</div>
    <div style="font-size:20px;font-weight:700;color:#14161f;margin-top:22px">Hi ${esc(first)},</div>
    <div style="display:inline-block;margin-top:12px;background:#ffffff;border:1px solid #d9d3f7;color:#4338ca;font-size:12px;font-weight:700;padding:5px 12px;border-radius:99px">You&#39;re one step away</div>
    <h1 style="font-size:32px;line-height:1.12;letter-spacing:-0.8px;margin:14px 0 12px;color:#14161f">Stop searching.<br><span style="color:#4338ca">Get pinged</span> when the right job appears.</h1>
    <p style="font-size:16px;line-height:1.6;color:#4a4f63;margin:0 0 22px">You signed up but haven&#39;t told us what job you want yet. Set it up once, it takes about two minutes, and every morning we email you only the new jobs that fit.</p>
    ${button}
    <div style="font-size:13px;color:#7b8096;margin-top:12px">Free. No credit card.</div>
  </td></tr>
  <tr><td style="padding:30px 30px 6px">
    <div style="font-size:13px;font-weight:700;color:#7b8096;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:12px">Here&#39;s what lands in your inbox</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f6fb;border-radius:16px"><tr><td style="padding:14px 14px 4px">
      <div style="font-size:13px;font-weight:700;color:#4338ca;margin:0 0 10px 2px">&#128236; New jobs, every morning at 9 AM</div>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${example}</table>
    </td></tr></table>
    <div style="font-size:12px;color:#9aa0b4;margin:8px 0 0 2px">Example jobs, to show how it looks.</div>
  </td></tr>
  <tr><td style="padding:24px 30px 4px">
    <div style="font-size:20px;font-weight:800;letter-spacing:-0.4px;color:#14161f;margin-bottom:16px">Two steps, then it runs itself</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${step(1, "Tell us what you want", "Job titles, cities, remote or office, and your experience.")}
      ${step(2, "Wake up to matches", "Every day at 9 AM we email only new jobs that fit, each with a direct apply link.")}
    </table>
  </td></tr>
  <tr><td align="center" style="padding:8px 30px 32px">${button}</td></tr>
  <tr><td style="padding:18px 30px 26px;border-top:1px solid #ece9f5;font-size:13px;line-height:1.6;color:#7b8096">
    You get this because you signed up at JobPing. <a href="${unsubscribe}" style="color:#7b8096">Unsubscribe</a>
  </td></tr>
  </table></td></tr></table></body></html>`;
  const text = [
    `Hi ${first},`, "",
    "You're one step away. Stop searching. Get pinged when the right job appears.", "",
    "You signed up but haven't told us what job you want yet. Set it up once (about two minutes) and every morning we email you only the new jobs that fit.", "",
    "1. Tell us what you want: job titles, cities, remote or office, and your experience.",
    "2. Wake up to matches: every day at 9 AM, only new jobs that fit, each with a direct apply link.", "",
    `Finish setting up: ${link}`, "",
    `Unsubscribe: ${unsubscribe}`,
  ].join("\n");
  return { subject, html, text };
}

/** Sent on days with nothing new, so people always hear from us and know the service is alive. */
export function quietEmail(opts: { name: string; siteUrl: string; unsubscribe: string; searchLabel: string; needsTitles?: boolean; past?: PastJob[] }) {
  const { name, siteUrl, unsubscribe, searchLabel, past = [] } = opts;
  const pb = pastBlock(past, siteUrl);
  const first = name.trim().split(/\s+/)[0] || "there";
  if (opts.needsTitles) return setupReminder({ first, siteUrl, unsubscribe });
  const subject = `No new ${searchLabel} jobs today. Your earlier matches are still waiting`;
  const html = `<!doctype html><html><body style="margin:0;background:#fbfaf8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e4de;border-radius:16px">
  <tr><td style="padding:28px">
    <div style="font-size:15px;font-weight:700;color:#4338ca">JobPing</div>
    <h1 style="font-size:22px;line-height:1.3;margin:10px 0 8px;color:#14161f">Hi ${esc(first)}, nothing new today</h1>
    <p style="font-size:15px;line-height:1.6;color:#4a4f63;margin:0 0 12px">We checked this morning and no new jobs matched your search for <b>${esc(searchLabel)}</b>. We'll keep looking and email you as soon as something shows up.</p>
    <p style="font-size:15px;line-height:1.6;color:#4a4f63;margin:0 0 18px">In the meantime, your earlier matches are below, and always on your JobPing page.</p>
  </td></tr>
  ${pb.html}
  <tr><td style="padding:18px 28px 26px;border-top:1px solid #e7e4de;font-size:13px;line-height:1.6;color:#7b8096">
    Want more results? <a href="${siteUrl}/settings" style="color:#4338ca">Add more cities or job titles</a>.<br>
    You get this because you signed up at JobPing. <a href="${unsubscribe}" style="color:#7b8096">Unsubscribe</a>
  </td></tr>
  </table></td></tr></table></body></html>`;
  const text = [
    `Hi ${first}, nothing new today.`, "",
    `We checked this morning and no new jobs matched your search for ${searchLabel}. We'll email you as soon as something shows up.`,
    "In the meantime, your earlier matches are below, and always on your JobPing page.", "",
    ...pb.text, "",
    `More results? Add cities or job titles: ${siteUrl}/settings`,
    `Unsubscribe: ${unsubscribe}`,
  ].join("\n");
  return { subject, html, text };
}
