import type { Metadata } from "next";
import { AccountPanel } from "@/components/AccountPanel";
import { EmailSettings } from "@/components/EmailSettings";
import { PrefsForm } from "@/components/PrefsForm";
import { ProfileForm } from "@/components/ProfileForm";
import { SettingsTabs, type SettingsTab } from "@/components/SettingsTabs";
import { getAppContext } from "@/lib/app-data";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const ctx = await getAppContext();
  const initial: SettingsTab = tab === "search" || tab === "you" || tab === "account" ? tab : "email";
  const initials = (ctx.profile.full_name || ctx.email).trim().slice(0, 1).toUpperCase();

  return (
    <div>
      <div className="mx-auto mb-6 flex max-w-3xl items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl font-extrabold text-brand-ink" style={{ background: "linear-gradient(135deg,var(--brand),var(--brand-2))" }} aria-hidden>{initials}</span>
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-extrabold tracking-tight">{ctx.profile.full_name || "Settings"}</h1>
          <p className="truncate text-[15px] text-ink-2">{ctx.email}</p>
        </div>
      </div>

      <SettingsTabs
        initial={initial}
        panes={{
          email: <EmailSettings userId={ctx.userId} email={ctx.email} initialOn={ctx.prefs.email_digest} initialHour={ctx.prefs.delivery_hour} />,
          search: <PrefsForm userId={ctx.userId} initial={ctx.prefs} />,
          you: (
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl" aria-hidden>👤</span>
                <div><h2 className="text-lg font-extrabold tracking-tight">About you</h2><p className="mt-0.5 text-sm text-ink-2">Recruiters can reach you with these details.</p></div>
              </div>
              <ProfileForm userId={ctx.userId} initial={ctx.profile} demo={ctx.demo} submitLabel="Save" />
            </section>
          ),
          account: <AccountPanel email={ctx.email} />,
        }}
      />
    </div>
  );
}
