"use client";
import { X } from "lucide-react";
import { useRef, useState } from "react";

export function TagInput({ value, onChange, placeholder, suggestions = [], aliases = {}, enterContinues = false }: { value: string[]; onChange: (v: string[]) => void; placeholder: string; suggestions?: string[]; aliases?: Record<string, string>; enterContinues?: boolean }) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function add(raw: string) {
    const items = raw.split(",").map((s) => s.trim()).filter(Boolean);
    const next = [...value];
    for (const i of items) if (!next.some((v) => v.toLowerCase() === i.toLowerCase()) && next.length < 15) next.push(i);
    onChange(next);
    setText("");
    inputRef.current?.focus(); // keep the keyboard flowing: Enter on an empty box then moves on
  }

  return (
    <div>
      <div className="flex min-h-[46px] flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 focus-within:border-brand focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand)_22%,transparent)]">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-1 pl-3 pr-1.5 text-sm font-medium text-brand">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))} className="grid h-5 w-5 place-items-center rounded-full hover:bg-brand/15"><X size={13} /></button>
          </span>
        ))}
        <input
          ref={inputRef}
          className="min-w-[140px] flex-1 bg-transparent px-1.5 text-[15px] outline-none placeholder:text-ink-3"
          value={text}
          placeholder={value.length ? "Add another…" : placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              // On an empty box, Enter can pass through to the surrounding form ("continue") when asked to.
              if (text.trim()) { e.preventDefault(); add(text); }
              else if (!(e.key === "Enter" && enterContinues)) e.preventDefault();
            }
            else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={() => text.trim() && add(text)}
        />
      </div>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase())).filter((s) => { const q = text.trim().toLowerCase(); return !q || `${s} ${aliases[s] ?? ""}`.toLowerCase().includes(q); }).slice(0, 8).map((s) => (
            <button key={s} type="button" className="chip !py-1 !text-[13px]" onClick={() => add(s)}>+ {s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
