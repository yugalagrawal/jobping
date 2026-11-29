"use client";
import { useState } from "react";

export type SettingsTab = "email" | "search" | "you" | "account";
const TABS: { id: SettingsTab; emoji: string; label: string }[] = [
  { id: "email", emoji: "📬", label: "Email" },
  { id: "search", emoji: "🎯", label: "Job search" },
  { id: "you", emoji: "👤", label: "About you" },
  { id: "account", emoji: "⚙️", label: "Account" },
];

/** Tab bar that stays visible while you scroll. All panes stay mounted, so unsaved edits survive a tab switch. */
export function SettingsTabs({ initial, panes }: { initial: SettingsTab; panes: Record<SettingsTab, React.ReactNode> }) {
  const [tab, setTab] = useState<SettingsTab>(initial);
  const pick = (id: SettingsTab) => { setTab(id); window.history.replaceState(null, "", id === "email" ? window.location.pathname : `?tab=${id}`); window.scrollTo({ top: 0 }); };
  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 border-b border-line bg-bg/90 px-4 backdrop-blur sm:-mx-6 sm:px-6" role="tablist" aria-label="Settings sections">
        <div className="mx-auto flex max-w-3xl gap-1 overflow-x-auto py-2">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => pick(t.id)} className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[15px] font-semibold transition-colors ${tab === t.id ? "bg-brand text-brand-ink shadow-sm" : "text-ink-2 hover:bg-surface-2"}`}>
              <span aria-hidden>{t.emoji}</span>{t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-6 max-w-3xl">
        {TABS.map((t) => <div key={t.id} role="tabpanel" hidden={tab !== t.id} className={tab === t.id ? "step-in space-y-5" : ""}>{panes[t.id]}</div>)}
      </div>
    </div>
  );
}
