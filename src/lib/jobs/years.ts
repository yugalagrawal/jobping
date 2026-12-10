/** Pulls the "years of experience" a job asks for out of its description text. */

/** Turns job-ad HTML (sometimes entity-escaped) into plain text. */
export function htmlToText(html: string): string {
  return html
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/<\/(p|div|li|h\d|br|ul|ol)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+/g, " ");
}

const PATTERNS: RegExp[] = [
  // "7+ years of professional experience", "5-8 years relevant product experience"
  /(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|—|to)\s*\d{1,2}\s*\+?)?\s*(?:years?|yrs?)\b[^.\n]{0,60}?\b(?:experience|exp)\b/gi,
  // "experience of 5+ years", "experience: 5 years"
  /\b(?:experience|exp)\b[^.\n]{0,40}?(\d{1,2})\s*(?:\+|plus)?\s*(?:years?|yrs?)\b/gi,
  // "minimum 5 years", "at least 6 yrs"
  /(?:minimum|at least|min\.?)\s*(?:of\s*)?(\d{1,2})\s*(?:\+|plus)?\s*(?:years?|yrs?)\b/gi,
];

/** The highest "N years" requirement mentioned (lower end of ranges), or null if none is stated. */
export function extractMinYears(text: string | undefined | null): number | null {
  if (!text) return null;
  const plain = text.includes("<") || text.includes("&lt;") ? htmlToText(text) : text;
  let best: number | null = null;
  for (const re of PATTERNS) {
    for (const m of plain.matchAll(re)) {
      const n = Number(m[1]);
      if (n >= 1 && n <= 25 && (best == null || n > best)) best = n;
    }
  }
  return best;
}

/** Years written in a job TITLE, e.g. "Backend Engineer (7+ yrs)" or "Engineer - 5 years". 0 if none. */
export function titleYears(title: string): number {
  const m = title.match(/(\d{1,2})\s*\+?\s*(?:-\s*\d{1,2}\s*)?(?:years?|yrs?)\b/i);
  const n = m ? Number(m[1]) : 0;
  return n >= 1 && n <= 25 ? n : 0;
}
