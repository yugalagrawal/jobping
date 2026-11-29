"use client";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { DeleteAccount } from "@/components/DeleteAccount";

export function AccountPanel({ email }: { email: string }) {
  const router = useRouter();
  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl" aria-hidden>✉️</span>
          <div className="min-w-0"><h2 className="text-lg font-extrabold tracking-tight">Your login</h2><p className="mt-0.5 break-all text-[15px] text-ink-2">{email}</p></div>
        </div>
        <button className="btn btn-ghost mt-5 w-full sm:w-auto" onClick={async () => { await createClient().auth.signOut(); router.replace("/"); router.refresh(); }}><LogOut size={17} /> Log out</button>
      </section>

      <section className="rounded-3xl border border-bad/30 bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-warn-soft text-xl" aria-hidden>🗑️</span>
          <div><h2 className="text-lg font-extrabold tracking-tight">Delete my account</h2><p className="mt-0.5 text-[15px] text-ink-2">Removes your account, search and saved jobs for good. You can sign up again any time.</p></div>
        </div>
        <div className="mt-5"><DeleteAccount /></div>
      </section>
    </div>
  );
}
