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
          <Link className="block text-ink-2 hover:text-ink" href="/#how">How it works</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/companies">Top 100 companies</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/#sources">Sources</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/pricing">Pricing</Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Legal</p>
          <Link className="block text-ink-2 hover:text-ink" href="/privacy">Privacy policy</Link>
          <Link className="block text-ink-2 hover:text-ink" href="/terms">Terms of use</Link>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-ink-3">
        © JobPing. We link to jobs on their original sites; apply there.
      </div>
    </footer>
  );
}
