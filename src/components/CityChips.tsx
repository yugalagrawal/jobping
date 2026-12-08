"use client";
import { Check } from "lucide-react";
import { useState } from "react";

const MAX = 15;
// One flat row: everywhere first, then the five biggest tech hubs in India. Anything else can be typed in.
const PLACES = ["India", "Global", "Bangalore", "Hyderabad", "Pune", "Delhi NCR", "Chennai"];

/** A short row of tap-to-select bubbles so people can pick several without searching. */
export function CityChips({ value, onChange, enterContinues = false }: { value: string[]; onChange: (v: string[]) => void; enterContinues?: boolean }) {
  const [text, setText] = useState("");
  const has = (t: string) => value.some((v) => v.toLowerCase() === t.toLowerCase());
  const toggle = (l: string) => {
    if (has(l)) onChange(value.filter((v) => v.toLowerCase() !== l.toLowerCase()));
    else if (value.length < MAX) onChange([...value, l]);
  };
  const known = (t: string) => PLACES.find((p) => p.toLowerCase() === t.toLowerCase());
  const custom = value.filter((v) => !known(v));

  function addTyped(e: React.KeyboardEvent) {
    const t = text.trim();
    if (!t) { if (!enterContinues) e.preventDefault(); return; }
    e.preventDefault();
    const name = known(t) ?? t;
    if (!has(name) && value.length < MAX) onChange([...value, name]);
    setText("");
  }

  const chip = (label: string) => {
    const on = has(label);
    return (
      <button key={label} type="button" aria-pressed={on} onClick={() => toggle(label)} className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[15px] font-medium transition-colors ${on ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface text-ink hover:border-brand/50"}`}>
        {on && <Check size={14} />}{label}
      </button>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[...PLACES, ...custom].map((l) => chip(l))}
      </div>
      <div>
        <input
          className="input"
          value={text}
          placeholder="Another city? Type it and press Enter"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") addTyped(e); }}
          aria-label="Add another city"
        />
      </div>
    </div>
  );
}
