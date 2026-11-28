import type { Metadata } from "next";
import { DeleteAccount } from "@/components/DeleteAccount";
import { PauseToggle } from "@/components/PauseToggle";
import { PrefsForm } from "@/components/PrefsForm";
import { ProfileForm } from "@/components/ProfileForm";
import { getAppContext } from "@/lib/app-data";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings() {
  const ctx = await getAppContext();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>

      <section className="card space-y-5 p-6">
        <h2 className="text-lg font-bold">Delivery</h2>
        <div className="space-y-1">
          <p className="font-semibold">Daily email</p>
          <p className="text-sm text-ink-2">
            {ctx.prefs.email_digest
              ? <>Sent to <b>{ctx.email}</b> at <b>{((ctx.prefs.delivery_hour + 11) % 12) + 1}:00 {ctx.prefs.delivery_hour < 12 ? "AM" : "PM"} IST</b>. Change the time or turn it off under Job preferences below.</>
              : <>Off. Turn it on under <b>Daily email</b> in Job preferences below.</>}
          </p>
        </div>
        <div className="flex items-center justify-between gap-3">
          <div><p className="font-semibold">Telegram alerts</p><p className="text-sm text-ink-2">Get your jobs in Telegram too.</p></div>
          <span className="badge badge-warn">Coming soon</span>
        </div>
        <hr className="border-line" />
        <PauseToggle userId={ctx.userId} active={ctx.prefs.active} />
      </section>

      <section className="card p-6 sm:p-8">
        <h2 className="mb-6 text-lg font-bold">Your profile</h2>
        <ProfileForm userId={ctx.userId} initial={ctx.profile} demo={ctx.demo} submitLabel="Save profile" />
      </section>

      <section className="card p-6 sm:p-8">
        <h2 className="mb-6 text-lg font-bold">Job preferences</h2>
        <PrefsForm userId={ctx.userId} initial={ctx.prefs} plan={ctx.plan} submitLabel="Save changes" />
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="text-lg font-bold">Account</h2>
        <p className="text-sm text-ink-2">Signed in as <b>{ctx.email}</b></p>
        <DeleteAccount />
      </section>
    </div>
  );
}
