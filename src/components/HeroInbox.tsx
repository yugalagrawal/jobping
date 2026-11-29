"use client";
import { Mail } from "lucide-react";
import { useState } from "react";

// Companies shown as examples only. No job titles, so every kind of job seeker sees themselves in it.
const SETS: [string, string][][] = [
  [["Google", "Bengaluru"], ["Flipkart", "Bengaluru"], ["Razorpay", "Remote"]],
  [["Microsoft", "Hyderabad"], ["Swiggy", "Bengaluru"], ["Atlassian", "Remote"]],
  [["Amazon", "Gurugram"], ["Adobe", "Noida"], ["CRED", "Bengaluru"]],
];

const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

export function HeroInbox() {
  const [set, setSet] = useState(0);
  return (
    <div className="pointer-events-none select-none" role="img" aria-label="Animation of new job emails from well-known companies arriving in an inbox">
      <div className="mx-auto w-full max-w-sm">
        <div className="rounded-[24px] border border-line bg-surface p-3 shadow-[var(--shadow)]">
          <div className="flex items-center justify-between rounded-2xl bg-surface-2 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full text-brand-ink" style={{ background: "linear-gradient(135deg,var(--brand),var(--brand-2))" }}><Mail size={16} /></span>
              <div><p className="text-sm font-semibold">Your inbox</p><p className="text-xs text-ink-3">new jobs · every morning</p></div>
            </div>
            <span className="relative flex h-6 w-6">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-40" />
              <span className="relative grid h-6 w-6 place-items-center rounded-full bg-brand text-[11px] font-bold text-brand-ink">3</span>
            </span>
          </div>
          <div className="space-y-2.5 p-3">
            {SETS[set].map(([company, place], i) => {
              const h = hue(company);
              return (
                <div
                  key={company}
                  className={`inbox-row inbox-row-${i + 1} rounded-xl border border-line p-3`}
                  // Swap to the next set of companies exactly when a loop ends, while the rows are invisible.
                  onAnimationIteration={i === 0 ? () => setSet((s) => (s + 1) % SETS.length) : undefined}
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-base font-extrabold" style={{ background: `hsl(${h} 70% 50% / 0.14)`, color: `hsl(${h} 60% 42%)` }}>{company[0]}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold">{company}</p>
                      <p className="text-sm text-ink-2">New job · {place}</p>
                    </div>
                    <span className="shrink-0 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brand-ink">View &amp; apply</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <p className="mt-3 text-center text-sm text-ink-3">Jobs that fit you, delivered to your inbox every day</p>
      </div>
    </div>
  );
}
