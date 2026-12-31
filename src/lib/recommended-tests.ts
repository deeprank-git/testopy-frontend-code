import { isPublishedVisible } from "@/lib/publish";

type RecommendableTest = {
  _id: string;
  isPublished?: boolean;
  isActive?: boolean;
  attemptsCount?: number;
  testSeries?: { _id?: string } | string | null;
};

export function testSeriesId(test: Pick<RecommendableTest, "testSeries">): string | undefined {
  const series = test.testSeries;
  return (typeof series === "object" ? series?._id : series) ?? undefined;
}

/**
 * The most attempted tests the student hasn't taken, and how many tests there
 * are to take at all. Tests whose exam is missing, archived or a draft don't
 * count: students never get those, but the API still lists them for admins.
 */
export function recommendTests<T extends RecommendableTest>(
  tests: T[],
  seriesById: Map<string, { isPublished?: boolean; isActive?: boolean }>,
  attemptedTestIds: Set<string | undefined>,
  limit = 3,
): { recommended: T[]; available: number } {
  const visible = tests.filter(
    (t) => isPublishedVisible(t) && isPublishedVisible(seriesById.get(testSeriesId(t) ?? "")),
  );
  const recommended = visible
    .filter((t) => !attemptedTestIds.has(t._id))
    .sort((a, b) => (b.attemptsCount ?? 0) - (a.attemptsCount ?? 0))
    .slice(0, limit);
  return { recommended, available: visible.length };
}
