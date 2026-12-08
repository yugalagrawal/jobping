"use client";
import { Check, Plus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { canonicalTitle, searchTitles } from "@/lib/titles";

const MAX = 10;

/**
 * Multi-select job title picker. People choose from a long list of real titles (full names and short forms
 * like SDE 2 or PM). If they type something we don't know, we ask once whether it is really their job title.
 */
export function TitlePicker({ value, onChange, placeholder = "Search job titles, like Software Engineer or SDE 2", enterContinues = false }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; enterContinues?: boolean }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const has = (t: string) => value.some((v) => v.toLowerCase() === t.toLowerCase());
  const results = useMemo(() => searchTitles(text), [text]);
  const typed = text.trim();
  const known = typed ? canonicalTitle(typed) : null;
  const showList = open && (typed.length > 0 || confirm !== null); // the list only appears once they start typing
  const canAddOwn = typed.length >= 2 && !known && !results.some((r) => r.title.toLowerCase() === typed.toLowerCase());

  useEffect(() => {
    const away = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) { setOpen(false); setConfirm(null); } };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, []);

  const toggle = (title: string) => {
    if (has(title)) onChange(value.filter((v) => v.toLowerCase() !== title.toLowerCase()));
    else if (value.length < MAX) onChange([...value, title]);
    setText(""); setConfirm(null);
    inputRef.current?.focus();
  };

  function onEnter(e: React.KeyboardEvent) {
    if (!typed) { if (!enterContinues) e.preventDefault(); return; }
    e.preventDefault();
    if (known) return toggle(known);
    if (results.length) return toggle(results[0].title);
    if (canAddOwn) setConfirm(typed);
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
          className="min-w-[160px] flex-1 bg-transparent px-1.5 text-[15px] outline-none placeholder:text-ink-3"
          value={text}
          placeholder={value.length ? "Add another…" : placeholder}
          onChange={(e) => { setText(e.target.value); setOpen(true); setConfirm(null); }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onEnter(e);
            else if (e.key === "Escape") { setOpen(false); setConfirm(null); }
            else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
          }}
          role="combobox" aria-controls="title-options" aria-expanded={showList} aria-autocomplete="list" aria-label="Job titles"
        />
        {showList && (
          <button type="button" className="btn btn-primary btn-sm ml-auto shrink-0" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.stopPropagation(); setOpen(false); setConfirm(null); inputRef.current?.blur(); }}>Done</button>
        )}
      </div>

      {showList && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow)]">
          {confirm ? (
            <div className="space-y-3 p-4">
              <p className="font-bold">Are you sure “{confirm}” is the real job title you&apos;re looking for?</p>
              <p className="text-sm text-ink-2">Short or vague words like “soft” or “so” match almost nothing useful. Real titles look like “Software Engineer” or “SDE 2”.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary btn-sm" onMouseDown={(e) => e.preventDefault()} onClick={() => toggle(confirm)}>Yes, that&apos;s the exact title</button>
                <button type="button" className="btn btn-ghost btn-sm" onMouseDown={(e) => e.preventDefault()} onClick={() => setConfirm(null)}>No, let me pick from the list</button>
              </div>
            </div>
          ) : (
            <>
              <ul id="title-options" role="listbox" aria-multiselectable className="max-h-72 overflow-y-auto overscroll-contain py-1">
                {results.map((r) => {
                  const on = has(r.title);
                  return (
                    <li key={r.title} role="option" aria-selected={on}>
                      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => toggle(r.title)} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2 ${on ? "bg-brand-soft/60" : ""}`}>
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border ${on ? "border-brand bg-brand text-brand-ink" : "border-line"}`}>{on && <Check size={13} />}</span>
                        <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug">{r.title}<span className="block text-xs font-normal text-ink-3">{r.group}</span></span>
                      </button>
                    </li>
                  );
                })}
                {!results.length && !canAddOwn && <li className="px-4 py-3 text-sm text-ink-2">Keep typing, or scroll the list.</li>}
              </ul>
              {canAddOwn && (
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setConfirm(typed)} className="flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left text-[15px] font-semibold text-brand hover:bg-brand-soft/50">
                  <Plus size={16} /> Use “{typed}” as my own title
                </button>
              )}
              <div className="flex items-center justify-between border-t border-line px-4 py-2 text-xs text-ink-3">
                <span>{value.length}/{MAX} picked. Pick as many as you like.</span>
                <button type="button" className="font-semibold text-brand" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(false)}>Done</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
