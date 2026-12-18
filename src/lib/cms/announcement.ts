// The site-wide announcement bar (admin CMS "announcement"): when it shows.
// Dates are "YYYY-MM-DD" in the visitor's local time; the end date is
// inclusive. A dismissal is remembered against a hash of the text, so new
// text shows again.

export const ANNOUNCEMENT_DISMISSED_KEY = "testopy-announcement-dismissed";

type Window = { enabled: boolean; text: string; startsAt: string; endsAt: string };

/** Local midnight at the start of a "YYYY-MM-DD" day, or null if it isn't one. */
function dayStart(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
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
  const start = dayStart(content.startsAt);
  if (start && now < start) return false;
  const end = dayStart(content.endsAt);
  if (end) {
    const after = new Date(end);
    after.setDate(after.getDate() + 1);
    if (now >= after) return false;
  }
  return dismissedHash !== hashText(content.text);
}
