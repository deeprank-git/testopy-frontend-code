// Helpers for presenting real Test records next to their exam (TestSeries).
//
// Tests have no tier/stage field: the stage only exists inside the title that
// admins write ("SSC CGL 2026 – Tier-II Paper-I Mock Test 10"). These helpers
// read it from there and never invent one: a title without a recognisable
// stage simply has none.
//
// The stage is only ever used as a group heading or tag NEXT TO the title.
// A test's title is always displayed exactly as stored: do not add helpers
// that shorten, prefix or rebuild it (a shortened "Tier-I Mock Test 1" once
// made the public exam page disagree with the admin panel and dashboard).

const ROMAN: Record<string, string> = { "1": "I", "2": "II", "3": "III", "4": "IV" };

function roman(v: string) {
  return ROMAN[v] ?? v.toUpperCase();
}

/** "Tier-I", "Tier-II · Paper-I", "Prelims", "Mains" — or undefined. */
export function testStage(title: string | undefined): string | undefined {
  if (!title) return undefined;
  const tier = title.match(
    /\bTier[\s-]*(IV|I{1,3}|[1-4])\b(?:[\s-]*\(?\s*Paper[\s-]*(I{1,3}|[1-3])\b)?/i,
  );
  if (tier) {
    const base = `Tier-${roman(tier[1])}`;
    return tier[2] ? `${base} · Paper-${roman(tier[2])}` : base;
  }
  const paper = title.match(/\bPaper[\s-]*(I{1,3}|[1-3])\b/i);
  const phase = title.match(/\b(Prelims|Preliminary|Mains|Main)\b/i);
  if (phase) {
    const p = /^pre/i.test(phase[1]) ? "Prelims" : "Mains";
    return paper ? `${p} · Paper-${roman(paper[1])}` : p;
  }
  return paper ? `Paper-${roman(paper[1])}` : undefined;
}

export type ExamTestSummary = { mock: number; pyp: number; attempts: number };

type TestLike = { paperType?: string; attemptsCount?: number; testSeries?: unknown };

/** Published test counts per exam (TestSeries id), split mock vs previous-year. */
export function summariseTestsByExam<T extends TestLike>(
  tests: T[],
  seriesIdOf: (t: T) => string | undefined,
): Map<string, ExamTestSummary> {
  const map = new Map<string, ExamTestSummary>();
  for (const t of tests) {
    const id = seriesIdOf(t);
    if (!id) continue;
    const row = map.get(id) ?? { mock: 0, pyp: 0, attempts: 0 };
    if (t.paperType === "previous_year") row.pyp += 1;
    else row.mock += 1;
    row.attempts += t.attemptsCount ?? 0;
    map.set(id, row);
  }
  return map;
}

/** "20 mock tests · 4 previous papers" style label parts (zero counts omitted). */
export function testCountParts(s: ExamTestSummary | undefined): string[] {
  if (!s) return [];
  const parts: string[] = [];
  if (s.mock) parts.push(`${s.mock} mock test${s.mock === 1 ? "" : "s"}`);
  if (s.pyp) parts.push(`${s.pyp} previous paper${s.pyp === 1 ? "" : "s"}`);
  return parts;
}
