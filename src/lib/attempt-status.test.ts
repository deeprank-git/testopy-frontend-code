import { describe, expect, it } from "vitest";
import { formatScore, formatTimeLeft, openAttemptLabel, summariseAttempts } from "./attempt-status";

describe("summariseAttempts", () => {
  it("finds the unfinished attempt and the latest finished one per test", () => {
    const map = summariseAttempts([
      { _id: "a3", status: "paused", test: { _id: "t1" }, remainingSeconds: 90 },
      { _id: "a2", status: "completed", test: { _id: "t1" } },
      { _id: "a1", status: "auto-submitted", test: { _id: "t1" } },
      { _id: "b1", status: "completed", test: "t2" },
      { _id: "x", status: "completed", test: null },
    ]);
    expect(map.get("t1")).toMatchObject({
      count: 3,
      open: { _id: "a3" },
      lastCompleted: { _id: "a2" },
    });
    expect(map.get("t2")).toMatchObject({ count: 1, lastCompleted: { _id: "b1" } });
    expect(map.get("t2")?.open).toBeUndefined();
    expect(map.size).toBe(2);
  });

  it("counts in-progress and paused as unfinished", () => {
    expect(
      summariseAttempts([{ _id: "a", status: "in-progress", test: "t" }]).get("t")?.open?._id,
    ).toBe("a");
    expect(summariseAttempts([{ _id: "a", status: "paused", test: "t" }]).get("t")?.open?._id).toBe(
      "a",
    );
  });
});

describe("openAttemptLabel", () => {
  it("says Paused or In progress", () => {
    expect(openAttemptLabel({ _id: "a", status: "paused" })).toBe("Paused");
    expect(openAttemptLabel({ _id: "a", status: "in-progress" })).toBe("In progress");
  });
});

describe("formatScore", () => {
  it("shows the score out of the test's total marks when known", () => {
    expect(formatScore({ _id: "a", score: 12, test: { _id: "t", totalMarks: 50 } })).toBe(
      "Score 12/50",
    );
    expect(formatScore({ _id: "a", score: 0, test: "t" })).toBe("Score 0");
    expect(formatScore({ _id: "a" })).toBeUndefined();
  });
});

describe("formatTimeLeft", () => {
  it("formats seconds and minutes, rounding minutes up", () => {
    expect(formatTimeLeft(45)).toBe("45 sec left");
    expect(formatTimeLeft(60)).toBe("1 min left");
    expect(formatTimeLeft(61)).toBe("2 min left");
    expect(formatTimeLeft(undefined)).toBeUndefined();
  });
});
