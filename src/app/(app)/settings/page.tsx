import type { Metadata } from "next";
import { EmailSettings } from "@/components/EmailSettings";
import { PrefsForm } from "@/components/PrefsForm";
import { getAppContext } from "@/lib/app-data";

export const metadata: Metadata = { title: "Settings" };

export default async function Settings() {
  const ctx = await getAppContext();

  return (
    <div>
      <div className="mx-auto max-w-3xl space-y-5">
        <EmailSettings email={ctx.email} />
        <PrefsForm userId={ctx.userId} initial={ctx.prefs} />
      </div>
    </div>
  );
}
