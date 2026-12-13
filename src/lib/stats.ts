// Formats a real count for display: exact below 1,000, then Indian units
// (1.9K, 2.4L, 1.2Cr). It rounds down and adds "+" only when rounding hid
// part of the number, so a label never claims more than the data shows.

const UNITS = [
  { size: 1e7, suffix: "Cr" },
  { size: 1e5, suffix: "L" },
  { size: 1e3, suffix: "K" },
];

export function formatCount(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n) || n < 0) return "—";
  const v = Math.floor(n);
  const unit = UNITS.find((u) => v >= u.size);
  if (!unit) return String(v);
  const shown = Math.floor((v / unit.size) * 10) / 10;
  return `${shown}${unit.suffix}${shown * unit.size < v ? "+" : ""}`;
}
