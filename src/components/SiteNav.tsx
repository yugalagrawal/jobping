import Link from "next/link";
import { Logo } from "./Logo";
import { createClient, isConfigured } from "@/lib/supabase/server";
import { isDemoSession } from "@/lib/demo";

export async function SiteNav() {
  let signedIn = await isDemoSession();
  if (isConfigured()) {
    const supabase = await createClient();
    signedIn = !!(await supabase.auth.getUser()).data.user;
  }
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-7 text-[15px] text-ink-2 sm:flex">
          {/* Plain anchor on purpose: Next's Link does not re-scroll when the hash is already in the URL. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/#how" className="hover:text-ink">How it works</a>
          <Link href="/companies" className="hover:text-ink">Top 100 companies</Link>
          {/* Plain anchor on purpose: Next's Link does not re-scroll when the hash is already in the URL. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/#sources" className="hover:text-ink">Sources</a>
        </nav>
        <div className="flex items-center gap-2">
          {signedIn ? (
            <Link href="/dashboard" className="btn btn-primary btn-sm">Dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm">Log in</Link>
              <Link href="/signup" className="btn btn-primary btn-sm">Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
