import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assignExamImages, assignTypingImages, examImageGroup } from "./card-images";

describe("examImageGroup", () => {
  it("follows the category first", () => {
    expect(examImageGroup("SSC Exams", "SSC CGL")).toBe("general");
    expect(examImageGroup("Banking Exams", "IBPS RRB PO")).toBe("banking");
    expect(examImageGroup("Railways Exams", "RRB NTPC")).toBe("railway");
    expect(examImageGroup("Civil Services Exam", "UPSC CSE")).toBe("civil");
    expect(examImageGroup("Insurance Exams", "LIC AAO")).toBe("banking");
  });

  it("uses the exam name only when the category is generic", () => {
    expect(examImageGroup("Other Govt. Exams", "RRB NTPC")).toBe("railway");
    expect(examImageGroup("", "IBPS RRB PO")).toBe("banking");
    expect(examImageGroup(undefined, "Something else")).toBe("general");
  });
});

describe("assignExamImages", () => {
  it("never repeats a photo in a row while the set has unused ones", () => {
    const tests = ["a", "b", "c", "d"].map((_id) => ({ _id }));
    const out = assignExamImages(tests, () => "general");
    expect(new Set([...out.values()].map((i) => i.src)).size).toBe(4);
  });

  it("is stable for the same test", () => {
    const a = assignExamImages([{ _id: "x1" }], () => "banking").get("x1");
    const b = assignExamImages([{ _id: "x1" }], () => "banking").get("x1");
    expect(a).toEqual(b);
  });

  it("points at files that exist, with alt text", () => {
    const groups = ["general", "banking", "civil", "railway"] as const;
    for (const g of groups) {
      const tests = Array.from({ length: 6 }, (_, i) => ({ _id: `${g}${i}` }));
      for (const img of assignExamImages(tests, () => g).values()) {
        expect(img.alt.length).toBeGreaterThan(5);
        for (const part of img.srcSet.split(", ")) {
          expect(existsSync(join("public", part.split(" ")[0]))).toBe(true);
        }
      }
    }
  });
});

describe("assignTypingImages", () => {
  it("uses each language's own photos", () => {
    const out = assignTypingImages([
      { _id: "1", language: "en" as const },
      { _id: "2", language: "hi" as const },
      { _id: "3", language: "bn" as const },
    ]);
    expect(out.get("1")!.src).toContain("typing-en-");
    expect(out.get("2")!.src).toContain("typing-hi-");
    expect(out.get("3")!.src).toContain("typing-bn-");
  });
});
