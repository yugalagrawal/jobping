"use client";
import { useState } from "react";
import { PrefsForm, type PrefsValue } from "./PrefsForm";
import { ProfileForm, type ProfileValue } from "./ProfileForm";

export function OnboardingWizard({ userId, profile, prefs, plan, demo, startAt }: { userId: string; profile: ProfileValue; prefs: PrefsValue; plan: "free" | "premium"; demo: boolean; startAt: 1 | 2 }) {
  const [step, setStep] = useState<1 | 2>(startAt);
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center gap-3" aria-label={`Step ${step} of 2`}>
        {[1, 2].map((n) => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? "bg-brand" : "bg-line"}`} />)}
        <span className="text-sm font-semibold text-ink-3">Step {step} of 2</span>
      </div>
      {step === 1 ? (
        <>
          <h1 className="text-3xl font-extrabold tracking-tight">Let&apos;s set up your profile</h1>
          <p className="mt-2 text-ink-2">A few quick details so we can find the right jobs and reach you.</p>
          <div className="card mt-8 p-6 sm:p-8">
            <ProfileForm userId={userId} initial={profile} demo={demo} submitLabel="Continue" onDone={() => { setStep(2); window.scrollTo({ top: 0 }); }} />
          </div>
        </>
      ) : (
        <>
          <h1 className="text-3xl font-extrabold tracking-tight">What are you looking for?</h1>
          <p className="mt-2 text-ink-2">This is how we pick your daily matches. You can change it any time.</p>
          <div className="card mt-8 p-6 sm:p-8">
            <PrefsForm userId={userId} initial={prefs} plan={plan} redirectTo="/dashboard?welcome=1" submitLabel="Save and find jobs" />
          </div>
        </>
      )}
    </div>
  );
}
