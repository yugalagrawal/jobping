import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { getAppContext } from "@/lib/app-data";

export const metadata: Metadata = { title: "Let's get you set up" };

export default async function Onboarding() {
  const ctx = await getAppContext();
  if (ctx.onboarded) redirect("/dashboard");
  const fresh = ctx.demo; // the demo account starts with a blank slate too
  return (
    <OnboardingFlow
      userId={ctx.userId}
      email={ctx.email}
      demo={ctx.demo}
      initial={{
        name: ctx.profile.full_name,
        titles: fresh ? [] : ctx.prefs.titles,
        modes: [],
        cities: fresh ? [] : ctx.prefs.locations,
        years: fresh ? null : ctx.prefs.experience_years,
        months: fresh ? 0 : ctx.prefs.experience_months,
        companyTypes: fresh ? [] : ctx.prefs.company_types,
        tech: fresh ? [] : ctx.prefs.tech_stack,
        hour: 9,
        notice: ctx.profile.notice_period,
        phone: ctx.profile.phone,
      }}
    />
  );
}
