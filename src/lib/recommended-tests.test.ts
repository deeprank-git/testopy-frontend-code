import { describe, expect, it } from "vitest";
import { recommendTests } from "./recommended-tests";

const live = { isPublished: true, isActive: true };
const series = new Map([
  ["cgl", live],
  ["draft", { isPublished: false, isActive: true }],
  ["archived", { isPublished: true, isActive: false }],
]);
const test = (_id: string, testSeries: unknown, attemptsCount = 0) =>
  ({ _id, testSeries, attemptsCount, ...live }) as Parameters<typeof recommendTests>[0][number];
const ids = (r: ReturnType<typeof recommendTests>) => r.recommended.map((t) => t._id);

describe("recommendTests", () => {
  it("leaves out tests whose exam is deleted, a draft or archived", () => {
    const tests = [
      test("deleted", "gone", 9),
      test("none", null, 9),
      test("draft", "draft", 9),
      test("archived", "archived", 9),
      test("ok", "cgl"),
      test("populated", { _id: "cgl" }),
    ];
    const result = recommendTests(tests, series, new Set());
    expect(ids(result)).toEqual(["ok", "populated"]);
    expect(result.available).toBe(2);
  });

  it("puts the most attempted first and skips ones already taken", () => {
    const tests = [1, 5, 3, 4, 2].map((n) => test(`t${n}`, "cgl", n));
    expect(ids(recommendTests(tests, series, new Set(["t5"])))).toEqual(["t4", "t3", "t2"]);
  });

  it("tells 'all taken' apart from 'none available'", () => {
    const taken = recommendTests([test("a", "cgl")], series, new Set(["a"]));
    expect(taken).toEqual({ recommended: [], available: 1 });
    expect(recommendTests([test("a", "gone")], series, new Set())).toEqual({
      recommended: [],
      available: 0,
    });
  });

  it("leaves out unpublished tests", () => {
    const draft = { ...test("a", "cgl"), isPublished: false };
    expect(recommendTests([draft], series, new Set()).available).toBe(0);
  });
});
