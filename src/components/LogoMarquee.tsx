import type { CSSProperties } from "react";

/** A slowly moving row of logo pills. The list is repeated once so the loop has no gap. */
export function LogoMarquee({ items, reverse = false, seconds = 38 }: { items: { name: string; logo: string }[]; reverse?: boolean; seconds?: number }) {
  const group = (hidden: boolean) => (
    <ul className="marquee-group" aria-hidden={hidden || undefined}>
      {items.map((x) => (
        <li key={x.name} className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-2.5 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.logo} alt="" width={24} height={24} className="h-6 w-6 rounded-md object-contain" loading="lazy" />
          <span className="whitespace-nowrap text-[15px] font-semibold">{x.name}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee" style={{ "--marquee-seconds": `${seconds}s` } as CSSProperties} data-reverse={reverse || undefined}>
      <div className="marquee-track">{group(false)}{group(true)}</div>
    </div>
  );
}
