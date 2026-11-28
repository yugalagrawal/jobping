/** Normalises a phone number. Accepts Indian mobiles (10 digits starting 6-9, optional +91/0) or international numbers. */
export function normalizePhone(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const cleaned = raw.trim().replace(/[\s().-]/g, "");
  if (!cleaned) return { ok: false, error: "Enter a phone number." };
  if (!/^\+?\d+$/.test(cleaned)) return { ok: false, error: "Use digits only, with an optional + at the start." };
  const digits = cleaned.replace(/^\+/, "");

  if (!cleaned.startsWith("+")) {
    const local = digits.replace(/^(0|91)(?=\d{10}$)/, "");
    if (/^[6-9]\d{9}$/.test(local)) return { ok: true, value: `+91${local}` };
    return { ok: false, error: "Enter a 10-digit mobile number, or include your country code (e.g. +1…)." };
  }
  if (digits.startsWith("91")) {
    return /^91[6-9]\d{9}$/.test(digits) ? { ok: true, value: `+${digits}` } : { ok: false, error: "That Indian number doesn't look right. It should have 10 digits after +91." };
  }
  return digits.length >= 8 && digits.length <= 15 ? { ok: true, value: `+${digits}` } : { ok: false, error: "That number looks too short or too long." };
}
