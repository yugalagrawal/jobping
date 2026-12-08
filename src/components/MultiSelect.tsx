"use client";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Opt } from "@/lib/cities";

/** Dropdown multi-select with search. Options wrap on small screens instead of being cut off. */
export function MultiSelect({ value, onChange, options, placeholder, label, max = 15, allowCustom = false, enterContinues = false, customWord = "own", typeToSearch = false }: {
  value: string[]; onChange: (v: string[]) => void; options: Opt[]; placeholder: string; label: string; max?: number; allowCustom?: boolean; enterContinues?: boolean; customWord?: string;
  /** When true the list stays hidden until the user types, and a Done button sits in the field row. */
  typeToSearch?: boolean;
}) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const has = (t: string) => value.some((v) => v.toLowerCase() === t.toLowerCase());
  const q = text.trim().toLowerCase();
  const shown = useMemo(() => {
    const m = options.filter((o) => !q || o.label.toLowerCase().includes(q) || o.group.toLowerCase().includes(q));
    return m.sort((a, b) => Number(!!q && b.label.toLowerCase().startsWith(q)) - Number(!!q && a.label.toLowerCase().startsWith(q)));
  }, [options, q]);
  const showList = open && (!typeToSearch || q.length > 0);
  const canAddOwn = allowCustom && q.length >= 2 && shown.length === 0 && !has(text.trim()); // only when nothing in the list fits

  useEffect(() => {
    const away = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  const toggle = (l: string) => {
    if (has(l)) onChange(value.filter((v) => v.toLowerCase() !== l.toLowerCase()));
    else if (value.length < max) onChange([...value, l]);
    setText("");
    inputRef.current?.focus();
  };

  function onEnter(e: React.KeyboardEvent) {
    if (!q) { if (!enterContinues) e.preventDefault(); return; }
    e.preventDefault();
    if (shown.length) toggle(shown[0].label);
    else if (canAddOwn) toggle(text.trim());
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="flex min-h-[48px] flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-2 focus-within:border-brand focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--brand)_22%,transparent)]" onClick={() => { setOpen(true); inputRef.current?.focus(); }}>
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-brand-soft py-1 pl-3 pr-1.5 text-sm font-medium text-brand">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== v)); }} className="grid h-5 w-5 place-items-center rounded-full hover:bg-brand/15"><X size={13} /></button>
          </span>
        ))}
        <input
          ref={inputRef}
          className="min-w-[140px] flex-1 bg-transparent px-1.5 text-[15px] outline-none placeholder:text-ink-3"
          value={text}
          placeholder={value.length ? "Add another…" : placeholder}
          onChange={(e) => { setText(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEnter(e);
            else if (e.key === "Escape") setOpen(false);
            else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
          role="combobox" aria-controls={listId} aria-expanded={showList} aria-autocomplete="list" aria-label={label}
        />
        {typeToSearch ? (
          showList && <button type="button" className="btn btn-primary btn-sm ml-auto shrink-0" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); setOpen(false); inputRef.current?.blur(); }}>Done</button>
        ) : (
          <ChevronDown size={18} className={`ml-auto shrink-0 text-ink-3 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        )}
      </div>

      {showList && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow)]">
          <ul id={listId} role="listbox" aria-multiselectable className="max-h-72 overflow-y-auto overscroll-contain py-1">
            {shown.map((r) => {
              const on = has(r.label);
              return (
                <li key={r.label} role="option" aria-selected={on}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => toggle(r.label)} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2 ${on ? "bg-brand-soft/60" : ""}`}>
                    <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${on ? "border-brand bg-brand text-brand-ink" : "border-line"}`}>{on && <Check size={13} />}</span>
                    <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug">{r.label}<span className="block text-xs font-normal text-ink-3">{r.group}</span></span>
                  </button>
                </li>
              );
            })}
            {!shown.length && !canAddOwn && <li className="px-4 py-3 text-sm text-ink-2">Nothing matches. Keep typing, or scroll the list.</li>}
          </ul>
          {canAddOwn && (
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => toggle(text.trim())} className="flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left text-[15px] font-semibold text-brand hover:bg-brand-soft/50">
              <Plus size={16} /> Add “{text.trim()}” as my {customWord}
            </button>
          )}
          <div className="flex items-center justify-between border-t border-line px-4 py-2 text-xs text-ink-3">
            <span>{value.length}/{max} picked. Pick as many as you like.</span>
            <button type="button" className="font-semibold text-brand" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(false)}>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
