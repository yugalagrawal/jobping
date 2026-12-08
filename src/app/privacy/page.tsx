import type { Metadata } from "next";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Privacy() {
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-14 leading-relaxed text-ink-2 sm:px-6 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink">
        <h1 className="text-4xl font-extrabold tracking-tight text-ink">Privacy policy</h1>
        <p className="text-sm text-ink-3">Last updated: 9 December 2026</p>
        <p>JobPing finds jobs that match your preferences and sends them to you. This page explains what we collect and why.</p>
        <h2>What we collect</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>Your email address. We sign you in with a one-time code sent to it, so there is no password to store.</li>
          <li>Your profile: the name you want us to use and your phone number if you give one.</li>
          <li>The job preferences you enter: job titles, cities, work mode, years of experience, tech stack and kind of company.</li>
          <li>Your email settings: the daily email is sent at 9 AM India time.</li>
          <li>The jobs we showed you and whether you saved or hid them.</li>
          <li>Whether our emails reached you and whether you opened them, so we can fix delivery problems.</li>
        </ul>
        <h2>How we use it</h2>
        <p>Only to run your job search, send your alerts, and keep your account secure. Your phone number is kept on your profile so that, in future, you can choose to share it with recruiters. We never share it without your permission. We do not sell your data and we do not show ads.</p>
        <h2>Who processes it</h2>
        <p>We use Supabase to store account data, an email service to send your daily email, and a hosting provider to run the website. Job listings come from public sources and are shown with a link back to the original posting.</p>
        <h2>Your choices</h2>
        <p>You can pause alerts, unsubscribe from any email, or ask us to permanently delete your account and all of its data at any time by emailing <b>jobping@yprojects.in</b>.</p>
        <h2>Contact</h2>
        <p>Questions about privacy? Email the address listed on our website footer or reply to any email we send you.</p>
      </main>
      <SiteFooter />
    </>
  );
}
