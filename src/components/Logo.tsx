import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-bold text-[19px] tracking-tight text-ink">
      <span
        aria-hidden
        className="grid h-8 w-8 place-items-center rounded-[10px] text-brand-ink"
        style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-2))" }}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 2 11 13" />
          <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
        </svg>
      </span>
      JobPing
    </Link>
  );
}
