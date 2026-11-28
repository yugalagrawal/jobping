"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function PauseToggle({ userId, active }: { userId: string; active: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(active);
  async function flip() {
    const next = !on;
    setOn(next);
    await createClient().from("preferences").update({ active: next }).eq("user_id", userId);
    router.refresh();
  }
  return (
    <div className="flex items-center justify-between gap-4">
      <div><p className="font-semibold">Job alerts</p><p className="hint">{on ? "On. New matches arrive by email at the time you chose." : "Paused. You won't get new matches until you turn this on."}</p></div>
      <button role="switch" aria-checked={on} aria-label="Daily alerts" onClick={flip} className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-brand" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  );
}
