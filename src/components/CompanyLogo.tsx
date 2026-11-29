"use client";
import { useState } from "react";
import logos from "@/data/company-logos.json";

const HAS_LOGO = new Set<string>(logos);
const slugOf = (n: string) => n.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

/** A company's logo when we have one, otherwise a soft coloured letter tile. */
export function CompanyLogo({ name, size = 48 }: { name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const slug = slugOf(name);
  const box = { width: size, height: size };
  if (HAS_LOGO.has(slug) && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/logos/c/${slug}.png`} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(true)} style={box} className="shrink-0 rounded-2xl border border-line bg-white object-contain p-1.5" />;
  }
  const h = hue(name);
  return (
    <span aria-hidden style={{ ...box, background: `hsl(${h} 70% 50% / 0.14)`, color: `hsl(${h} 60% 40%)`, fontSize: size * 0.4 }} className="grid shrink-0 place-items-center rounded-2xl font-extrabold">
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}
