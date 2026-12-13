import { describe, expect, it } from "vitest";
import { shortTestTitle, summariseTestsByExam, testCountParts, testStage } from "./exam-tests";

describe("testStage", () => {
  it("reads tiers and papers from real titles", () => {
    expect(testStage("SSC CGL 2026 – Tier-I Mock Test 1")).toBe("Tier-I");
    expect(testStage("SSC CGL 2026 – Tier-II Paper-I Mock Test 10")).toBe("Tier-II · Paper-I");
    expect(testStage("SSC CGL Tier 1 2023 – Previous Year Paper (Shift 2)")).toBe("Tier-I");
    expect(testStage("SSC CPO SI Paper 1 2022 – Previous Year Paper (Shift 2)")).toBe("Paper-I");
    expect(testStage("IBPS PO 2024 Prelims (Memory Based Previous Year Paper)")).toBe("Prelims");
  });
  it("returns undefined when the title names no stage", () => {
    expect(testStage("SSC MTS 2023 – Previous Year Paper (Shift 1)")).toBeUndefined();
    expect(testStage(undefined)).toBeUndefined();
  });
});

describe("shortTestTitle", () => {
  it("drops the exam name and year prefix", () => {
    expect(shortTestTitle("SSC CGL 2026 – Tier-I Mock Test 1", "SSC CGL")).toBe(
      "Tier-I Mock Test 1",
    );
    expect(shortTestTitle("SSC CGL 2026 – Tier-II Paper-I Mock Test 10", "SSC CGL")).toBe(
      "Tier-II Paper-I Mock Test 10",
    );
  });
  it("keeps the year for previous-year papers", () => {
    expect(
      shortTestTitle("SSC MTS 2023 – Previous Year Paper (Shift 1)", "SSC MTS", { keepYear: true }),
    ).toBe("2023 – Previous Year Paper (Shift 1)");
  });
  it("keeps the full title when the exam name is not a prefix", () => {
    expect(shortTestTitle("RRB PO 2024 August 03 Prelims", "IBPS RRB PO")).toBe(
      "RRB PO 2024 August 03 Prelims",
    );
  });
});

describe("summariseTestsByExam", () => {
  it("counts mock and previous-year tests per exam", () => {
    const map = summariseTestsByExam(
      [
        { testSeries: "a", paperType: "mock", attemptsCount: 3 },
        { testSeries: "a", paperType: "previous_year", attemptsCount: 1 },
        { testSeries: "b", paperType: "previous_year" },
      ],
      (t) => t.testSeries as string,
    );
    expect(map.get("a")).toEqual({ mock: 1, pyp: 1, attempts: 4 });
    expect(testCountParts(map.get("b"))).toEqual(["1 previous paper"]);
  });
});
