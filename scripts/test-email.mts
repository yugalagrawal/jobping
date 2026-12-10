/** Sends two sample emails to TEST_EMAIL, to prove the setup works: one with exact matches, one with "0 exact matches" and nearby jobs. Does not touch the database. */
import { digestEmail, emailConfigured, emailProvider, sendEmail, unsubscribeUrl } from "../src/lib/email.ts";

const to = process.env.TEST_EMAIL;
if (!to) { console.error("Set TEST_EMAIL"); process.exit(1); }
if (!emailConfigured()) { console.error("Email is not configured"); process.exit(1); }
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const job = (id: string, company: string, title: string, location: string, remote: boolean, minYears?: number, tags: string[] = []) =>
  ({ id, source: remote ? "weworkremotely" : "career_pages", company, title, location, url: `${site}/dashboard`, remote, minYears, tags });
const unsub = unsubscribeUrl(site, "00000000-0000-0000-0000-000000000000");

const exact = [
  job("t1", "Sample Company", "Product Manager (sample)", "Bangalore", false, 2, ["SQL", "Jira"]),
  job("t2", "Example Co", "Associate Product Manager, Platform (sample)", "Anywhere in the World", true),
  job("t3", "Demo Labs", "Product Manager, Growth (sample)", "Bangalore", false, 3),
];
const nearby = [
  job("n1", "Sample Company", "Product Analyst (sample, nearby)", "Bangalore", false, 1, ["SQL"]),
  job("n2", "Example Co", "Program Manager (sample, nearby)", "Hyderabad", false),
  job("n3", "Demo Labs", "Business Analyst (sample, nearby)", "Remote - India", true),
];

const a = digestEmail({ name: "there", jobs: exact, siteUrl: site, unsubscribe: unsub, searchLabel: "Product Manager" });
await sendEmail({ to, ...a, subject: `[Test 1 of 2: exact matches] ${a.subject}`, unsubscribeUrl: unsub });
const b = digestEmail({ name: "there", jobs: [], nearby, siteUrl: site, unsubscribe: unsub, searchLabel: "Product Manager" });
await sendEmail({ to, ...b, subject: `[Test 2 of 2: 0 exact matches] ${b.subject}`, unsubscribeUrl: unsub });
console.log(`2 test emails sent to ${to} through ${emailProvider()}`);
