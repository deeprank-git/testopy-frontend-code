// Indian mobile numbers, mirroring the backend's utils/mobile.js: 10 digits
// starting 6–9, optionally with a +91 / 91 / 0 prefix, spaces or dashes.
// Returns the bare 10 digits, or null when the number is not valid.
export function normalizeMobile(value: string): string | null {
  let digits = value.replace(/[\s()-]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}
