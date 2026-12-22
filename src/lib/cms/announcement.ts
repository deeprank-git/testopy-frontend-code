// The site-wide announcement bar (admin CMS "announcement"): when it shows.
// Dates are "YYYY-MM-DD" days in India time (UTC+5:30, no daylight saving),
// the same on the server and in every browser, so the server-rendered page
// and the browser agree; the end date is inclusive. A dismissal is remembered against a hash of the text, so new
// text shows again.

export const ANNOUNCEMENT_DISMISSED_KEY = "testopy-announcement-dismissed";

type Window = { enabled: boolean; text: string; startsAt: string; endsAt: string };

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight India time at the start of a "YYYY-MM-DD" day (ms), or null if it isn't one. */
function dayStart(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - IST_OFFSET_MS;
}

/** A short, stable hash (djb2) of the announcement text. */
export function hashText(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export function isAnnouncementVisible(
  content: Window,
  now: Date,
  dismissedHash: string | null,
): boolean {
  if (!content.enabled || !content.text.trim()) return false;
  const t = now.getTime();
  const start = dayStart(content.startsAt);
  if (start !== null && t < start) return false;
  const end = dayStart(content.endsAt);
  if (end !== null && t >= end + DAY_MS) return false;
  return dismissedHash !== hashText(content.text);
}
