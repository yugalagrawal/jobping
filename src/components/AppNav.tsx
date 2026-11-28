"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Building2, LayoutDashboard, LogOut, Settings } from "lucide-react";
import { Logo } from "./Logo";
import { createClient } from "@/lib/supabase/client";

export function AppNav({ email, plan, demo }: { email: string; plan: string; demo?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const link = (href: string, label: string, Icon: typeof Settings) => (
    <Link href={href} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${path === href ? "bg-brand-soft text-brand" : "text-ink-2 hover:bg-surface-2"}`}>
      <Icon size={17} /><span className="hidden sm:inline">{label}</span>
    </Link>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Logo href="/dashboard" />
        <nav className="flex items-center gap-1">
          {link("/dashboard", "Matches", LayoutDashboard)}
          {link("/companies", "Top companies", Building2)}
          {link("/settings", "Settings", Settings)}
          <span className="mx-2 hidden h-5 w-px bg-line md:block" />
          <span className="hidden items-center gap-2 text-sm text-ink-3 md:flex">{email}{demo && <span className="badge badge-warn">Demo</span>}<span className={`badge ${plan === "premium" ? "badge-ok" : ""}`}>{plan === "premium" ? "Premium" : "Free"}</span></span>
          <button
            className="ml-1 grid h-9 w-9 place-items-center rounded-lg text-ink-2 hover:bg-surface-2"
            aria-label="Log out"
            onClick={async () => { await createClient().auth.signOut(); router.replace("/"); router.refresh(); }}
          ><LogOut size={17} /></button>
        </nav>
      </div>
    </header>
  );
}
