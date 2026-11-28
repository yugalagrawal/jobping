import type { Metadata } from "next";
import { OnboardingWizard } from "@/components/OnboardingWizard";
import { getAppContext } from "@/lib/app-data";
import { FREE_SOURCE_IDS } from "@/lib/sources";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function Onboarding() {
  const ctx = await getAppContext();
  const prefs = {
    ...ctx.prefs,
    titles: ctx.prefs.titles.length ? ctx.prefs.titles : ctx.profile.job_title ? [ctx.profile.job_title] : [],
    sources: ctx.prefs.sources.length ? ctx.prefs.sources : FREE_SOURCE_IDS,
  };
  return <OnboardingWizard userId={ctx.userId} profile={ctx.profile} prefs={prefs} plan={ctx.plan} demo={ctx.demo} startAt={ctx.onboarded ? 2 : 1} />;
}
