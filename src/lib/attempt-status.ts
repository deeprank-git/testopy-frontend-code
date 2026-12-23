// What a student's own attempts say about each test: is there an unfinished
// attempt to resume, and their latest finished one. Used by every test list
// (exam page, dashboard Mock Tests / Previous Year Papers, dashboard exam
// page) and the instructions page, so they all show the same Resume state.
// Data: GET /test-attempts/my-attempts (newest first). The backend finishes
// attempts whose time ran out before answering, so "open" ones can really
// be resumed.

export type MyAttempt = {
  _id: string;
  status?: string;
  test?: { _id?: string; totalMarks?: number } | string | null;
  /** Finished attempts: marks scored. */
  score?: number;
  /** Unfinished attempts only: seconds left (frozen while paused). */
  remainingSeconds?: number;
};
export type AttemptSummary = { count: number; open?: MyAttempt; lastCompleted?: MyAttempt };

export const FINISHED_STATUSES = new Set(["completed", "auto-submitted"]);
export const OPEN_STATUSES = new Set(["in-progress", "paused"]);

export const attemptTestId = (a: MyAttempt) =>
  (typeof a.test === "object" ? a.test?._id : a.test) ?? undefined;

/** Per test: how often this student took it, an unfinished attempt to resume, and the latest finished one. */
export function summariseAttempts(list: MyAttempt[]) {
  const map = new Map<string, AttemptSummary>();
  for (const a of list) {
    const testId = attemptTestId(a);
    if (!testId) continue;
    const s = map.get(testId) ?? { count: 0 };
    s.count++;
    if (!s.open && OPEN_STATUSES.has(a.status ?? "")) s.open = a;
    if (!s.lastCompleted && FINISHED_STATUSES.has(a.status ?? "")) s.lastCompleted = a;
    map.set(testId, s);
  }
  return map;
}

/** "Paused" or "In progress", for an unfinished attempt. */
export const openAttemptLabel = (a: MyAttempt) =>
  a.status === "paused" ? "Paused" : "In progress";

/** "Score 12/50" for a finished attempt; undefined when unknown. */
export function formatScore(a: MyAttempt) {
  if (typeof a.score !== "number") return undefined;
  const total = typeof a.test === "object" ? a.test?.totalMarks : undefined;
  return typeof total === "number" ? `Score ${a.score}/${total}` : `Score ${a.score}`;
}

/** "12 min left", "45 sec left"; undefined when unknown. */
export function formatTimeLeft(seconds?: number) {
  if (typeof seconds !== "number" || seconds < 0) return undefined;
  if (seconds < 60) return `${seconds} sec left`;
  return `${Math.ceil(seconds / 60)} min left`;
}
