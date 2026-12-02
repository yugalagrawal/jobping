import Link from "next/link";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-[1.4fr_1fr_1fr] sm:px-6">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-ink-3">
            Daily job matches from company career pages and remote job boards, emailed to you every day.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Product</p>
          {/* Plain anchor on purpose: Next's Link does not re-scroll when the hash is already in the URL. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="block text-ink-2 hover:text-ink" href="/#how">How it works</a>
          <Link className="block text-ink-2 hover:text-ink" href="/companies">Top 100 companies</Link>
          {/* Plain anchor on purpose: Next's Link does not re-scroll when the hash is already in the URL. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="block text-ink-2 hover:text-ink" href="/#sources">Sources</a>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Legal</p>
          <Link className="block text-ink-2 hover:text-ink" href="/privacy">Privacy policy</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/terms">Terms of use</Link>
        </div>
      </div>
      <div className="space-y-1.5 border-t border-line py-6 text-center text-sm text-ink-3">
        <p>
          Created &amp; managed by{" "}
          <a href="https://www.linkedin.com/in/yugal11/" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink-2 underline decoration-line underline-offset-4 transition-colors hover:text-brand hover:decoration-brand">Yugal Agarwal</a>
        </p>
        <p className="text-xs">© JobPing. We link to jobs on their original sites; apply there.</p>
      </div>
    </footer>
  );
}
