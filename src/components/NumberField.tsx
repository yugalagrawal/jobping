"use client";
import { useState } from "react";

/** A number the user can type directly (digits only, clamped to max). Used between the − and + buttons. */
export function NumberField({ value, max, onChange, label, className }: { value: number; max: number; onChange: (n: number) => void; label: string; className: string }) {
  const [draft, setDraft] = useState<string | null>(null); // what is being typed; null = show the real value (so − and + show through)
  return (
    <input
      type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" aria-label={label}
      value={draft ?? String(value)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const d = e.target.value.replace(/\D/g, "").slice(0, 2);
        setDraft(d);
        if (d !== "") onChange(Math.min(max, parseInt(d, 10)));
      }}
      onBlur={() => setDraft(null)}
      className={`${className} bg-transparent text-center tabular-nums outline-none focus:text-brand`}
    />
  );
}
