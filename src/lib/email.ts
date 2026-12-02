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

export function digestEmail(opts: { name: string; jobs: Job[]; siteUrl: string; unsubscribe: string; searchLabel: string; skillsHint?: boolean }) {
  const { name, jobs, siteUrl, unsubscribe, searchLabel, skillsHint } = opts;
  const first = name.trim().split(/\s+/)[0] || "there";
  const n = jobs.length;
  const subject = `${n} new ${searchLabel} job${n === 1 ? "" : "s"} for you today`;

  const rows = jobs.map((j) => `
    <tr><td style="padding:16px 0;border-top:1px solid #e7e4de">
      <div style="font-size:17px;font-weight:700;line-height:1.3;color:#14161f">${esc(j.title)}</div>
      <div style="font-size:15px;color:#4a4f63;margin-top:2px">${esc(j.company)} · ${esc((j.location || "Remote").slice(0, 60))}</div>
      <div style="font-size:13px;color:#7b8096;margin-top:2px">${esc(SOURCE_LABEL[j.source] ?? j.source)}${j.minYears ? ` · ${j.minYears}+ yrs` : ""}</div>
      ${j.tags?.length ? `<div style="margin-top:8px">${j.tags.slice(0, 6).map((t) => `<span style="display:inline-block;background:#eef0ff;color:#4338ca;font-size:12px;font-weight:600;padding:3px 9px;border-radius:99px;margin:0 4px 4px 0">${esc(t)}</span>`).join("")}</div>` : ""}
      <a href="${esc(j.url)}" style="display:inline-block;margin-top:10px;background:#4338ca;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:9px 16px;border-radius:9px">View &amp; apply</a>
    </td></tr>`).join("");

  const html = `<!doctype html><html><body style="margin:0;background:#fbfaf8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e4de;border-radius:16px">
  <tr><td style="padding:28px 28px 8px">
    <div style="font-size:15px;font-weight:700;color:#4338ca">JobPing</div>
    <h1 style="font-size:22px;line-height:1.3;margin:10px 0 4px;color:#14161f">Hi ${esc(first)}, ${n} new job${n === 1 ? "" : "s"} for you</h1>
    <p style="font-size:15px;color:#4a4f63;margin:0">Matched to your search for <b>${esc(searchLabel)}</b>.</p>
  </td></tr>
  <tr><td style="padding:8px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr>
  ${skillsHint ? `<tr><td style="padding:4px 28px 20px"><div style="background:#eef0ff;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.55;color:#34385a"><b>Want sharper matches?</b> Add filters like your skills or tech stack, and words to leave out, so you only see jobs that fit.<br><a href="${siteUrl}/settings" style="display:inline-block;margin-top:8px;color:#4338ca;font-weight:700">Add skill filters</a></div></td></tr>` : ""}
  <tr><td style="padding:20px 28px 28px;border-top:1px solid #e7e4de;font-size:13px;line-height:1.6;color:#7b8096">
    <a href="${siteUrl}/dashboard" style="color:#4338ca">See all matches</a> · <a href="${siteUrl}/settings" style="color:#4338ca">Change your search or time</a><br>
    You get this because you signed up at JobPing. <a href="${unsubscribe}" style="color:#7b8096">Unsubscribe</a>
  </td></tr>
  </table></td></tr></table></body></html>`;

  const text = [
    `Hi ${first}, ${n} new job${n === 1 ? "" : "s"} for you (${searchLabel}):`, "",
    ...jobs.map((j) => `${j.title}\n${j.company} · ${j.location || "Remote"}${j.tags?.length ? `\n${j.tags.slice(0, 6).join(", ")}` : ""}\n${j.url}\n`),
    ...(skillsHint ? [`Want sharper matches? Add skill filters (skills, tech stack, words to leave out): ${siteUrl}/settings`, ""] : []),
    `See all matches: ${siteUrl}/dashboard`,
    `Change your search or time: ${siteUrl}/settings`,
    `Unsubscribe: ${unsubscribe}`,
  ].join("\n");

  return { subject, html, text };
}

/** Sent on days with nothing new, so people always hear from us and know the service is alive. */
export function quietEmail(opts: { name: string; siteUrl: string; unsubscribe: string; searchLabel: string; needsTitles?: boolean }) {
  const { name, siteUrl, unsubscribe, searchLabel } = opts;
  const first = name.trim().split(/\s+/)[0] || "there";
  if (opts.needsTitles) {
    const subject = "Finish setting up JobPing to get jobs in your inbox";
    const link = `${siteUrl}/dashboard`;
    const html = `<!doctype html><html><body style="margin:0;background:#fbfaf8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e4de;border-radius:16px">
  <tr><td style="padding:28px">
    <div style="font-size:15px;font-weight:700;color:#4338ca">JobPing</div>
    <h1 style="font-size:22px;line-height:1.3;margin:10px 0 8px;color:#14161f">Hi ${esc(first)}, you're one step away</h1>
    <p style="font-size:15px;line-height:1.6;color:#4a4f63;margin:0 0 18px">Tell us the job you're looking for, like Software Engineer or Product Manager. It takes about two minutes, and from the next morning the new jobs that match you land in your inbox.</p>
    <a href="${link}" style="display:inline-block;background:#4338ca;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:10px">Finish setting up</a>
  </td></tr>
  <tr><td style="padding:18px 28px 26px;border-top:1px solid #e7e4de;font-size:13px;line-height:1.6;color:#7b8096">
    You get this because you signed up at JobPing. <a href="${unsubscribe}" style="color:#7b8096">Unsubscribe</a>
  </td></tr>
  </table></td></tr></table></body></html>`;
    const text = [`Hi ${first}, you're one step away.`, "", "Tell us the job you're looking for, like Software Engineer or Product Manager. It takes about two minutes, and from the next morning the new jobs that match you land in your inbox.", link, "", `Unsubscribe: ${unsubscribe}`].join("\n");
    return { subject, html, text };
  }
  const subject = `No new ${searchLabel} jobs today. Your earlier matches are still waiting`;
  const html = `<!doctype html><html><body style="margin:0;background:#fbfaf8;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e4de;border-radius:16px">
  <tr><td style="padding:28px">
    <div style="font-size:15px;font-weight:700;color:#4338ca">JobPing</div>
    <h1 style="font-size:22px;line-height:1.3;margin:10px 0 8px;color:#14161f">Hi ${esc(first)}, nothing new today</h1>
    <p style="font-size:15px;line-height:1.6;color:#4a4f63;margin:0 0 12px">We checked this morning and no new jobs matched your search for <b>${esc(searchLabel)}</b>. We'll keep looking and email you as soon as something shows up.</p>
    <p style="font-size:15px;line-height:1.6;color:#4a4f63;margin:0 0 18px">In the meantime, your earlier matches are in yesterday's email, and always on your JobPing page.</p>
    <a href="${siteUrl}/dashboard" style="display:inline-block;background:#4338ca;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:10px">Open my JobPing matches</a>
  </td></tr>
  <tr><td style="padding:18px 28px 26px;border-top:1px solid #e7e4de;font-size:13px;line-height:1.6;color:#7b8096">
    Want more results? <a href="${siteUrl}/settings" style="color:#4338ca">Add more cities or job titles</a>.<br>
    You get this because you signed up at JobPing. <a href="${unsubscribe}" style="color:#7b8096">Unsubscribe</a>
  </td></tr>
  </table></td></tr></table></body></html>`;
  const text = [
    `Hi ${first}, nothing new today.`, "",
    `We checked this morning and no new jobs matched your search for ${searchLabel}. We'll email you as soon as something shows up.`,
    "In the meantime, your earlier matches are in yesterday's email, and always on your JobPing page:",
    `${siteUrl}/dashboard`, "",
    `More results? Add cities or job titles: ${siteUrl}/settings`,
    `Unsubscribe: ${unsubscribe}`,
  ].join("\n");
  return { subject, html, text };
}
