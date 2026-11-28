/** Sends one sample digest email to TEST_EMAIL, to prove the email setup works. Does not touch the database. */
import { digestEmail, emailConfigured, emailProvider, sendEmail, unsubscribeUrl } from "../src/lib/email.ts";

const to = process.env.TEST_EMAIL;
if (!to) { console.error("Set TEST_EMAIL"); process.exit(1); }
if (!emailConfigured()) { console.error("Email is not configured"); process.exit(1); }
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const jobs = [
  { id: "t1", source: "career_pages", company: "Sample Company", title: "Senior Product Manager (test email)", location: "Bangalore", url: `${site}/dashboard`, remote: false },
  { id: "t2", source: "weworkremotely", company: "Example Co", title: "Product Manager, Platform (test email)", location: "Anywhere in the World", url: `${site}/companies`, remote: true },
];
const unsub = unsubscribeUrl(site, "00000000-0000-0000-0000-000000000000");
const mail = digestEmail({ name: "there", jobs, siteUrl: site, unsubscribe: unsub, searchLabel: "test" });
await sendEmail({ to, ...mail, subject: "JobPing test email", unsubscribeUrl: unsub });
console.log(`test email sent to ${to} through ${emailProvider()}`);
