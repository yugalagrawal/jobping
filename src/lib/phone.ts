/** Indian mobile numbers only: exactly 10 digits, starting with 6, 7, 8 or 9. Stored as +91XXXXXXXXXX. */
export function digitsOnly(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.length > 10) d = d.replace(/^(?:91|0)/, ""); // a pasted +91 or leading 0 is not part of the 10 digits
  return d.slice(0, 10);
}

/** Shows a stored +91 number as the plain 10 digits people type. */
export function displayPhone(stored: string) {
  return stored.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").slice(0, 10);
}

export function normalizePhone(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const d = digitsOnly(raw);
  if (d.length === 0) return { ok: false, error: "Enter your 10-digit mobile number." };
  if (d.length < 10) return { ok: false, error: `That's ${d.length} digits. We need 10.` };
  if (!/^[6-9]/.test(d)) return { ok: false, error: "Indian mobile numbers start with 6, 7, 8 or 9." };
  return { ok: true, value: `+91${d}` };
}
