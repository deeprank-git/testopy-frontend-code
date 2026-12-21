import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CARD_IMAGE_SLOTS,
  assignExamImages,
  assignTypingImages,
  cardImageSet,
  examImageGroup,
} from "./card-images";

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
        for (const part of img.srcSet!.split(", ")) {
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

describe("CMS card images (home.cardImages)", () => {
  const slotOf = (prefix: string, i: number) =>
    CARD_IMAGE_SLOTS.findIndex((s) => s.prefix === prefix && s.index === i);
  // The CMS list as resolveSection gives it: every slot, visible, defaults.
  const defaults = () =>
    CARD_IMAGE_SLOTS.map((s, slot) => ({ slot, image: s.image.src, alt: s.image.alt }));

  it("lists every built-in photo once, in pool order", () => {
    expect(CARD_IMAGE_SLOTS.length).toBe(23);
    expect(CARD_IMAGE_SLOTS[0]).toMatchObject({ prefix: "exam", index: 0 });
    expect(new Set(CARD_IMAGE_SLOTS.map((s) => s.image.src)).size).toBe(23);
  });

  it("gives the built-in result when nothing was changed", () => {
    const tests = ["a", "b", "c"].map((_id) => ({ _id }));
    const set = cardImageSet(defaults());
    expect(assignExamImages(tests, () => "banking", set)).toEqual(
      assignExamImages(tests, () => "banking"),
    );
  });

  it("uses a replaced photo (one size, resolved) and its alt text", () => {
    const items = defaults();
    const slot = slotOf("banking", 0);
    items[slot] = { slot, image: "/uploads/bank.jpg", alt: "Bank counter" };
    // Only slot 0 left visible in the pool, so every card gets it.
    const set = cardImageSet(
      items.filter((it) => !it.image.includes("banking-") || it.slot === slot),
      (u) => `https://api.example.com${u}`,
    );
    const img = assignExamImages([{ _id: "x" }], () => "banking", set).get("x")!;
    expect(img).toEqual({ src: "https://api.example.com/uploads/bank.jpg", alt: "Bank counter" });
  });

  it("keeps the built-in sizes when only the alt text changed", () => {
    const items = defaults().filter(
      (it) => it.slot === slotOf("typing-en", 1) || !it.image.includes("typing-en-"),
    );
    items.find((it) => it.slot === slotOf("typing-en", 1))!.alt = "Typing";
    const img = assignTypingImages(
      [{ _id: "t", language: "en" as const }],
      cardImageSet(items),
    ).get("t")!;
    expect(img.alt).toBe("Typing");
    expect(img.srcSet).toContain("typing-en-2-480.webp");
  });

  it("skips hidden photos, but uses the built-in ones if a whole set is hidden", () => {
    const hiddenOne = slotOf("civil", 0);
    const set = cardImageSet(defaults().filter((it) => it.slot !== hiddenOne));
    const tests = Array.from({ length: 6 }, (_, i) => ({ _id: `c${i}` }));
    const srcs = [...assignExamImages(tests, () => "civil", set).values()].map((i) => i.src);
    expect(srcs.some((s) => s.includes("civil-1-"))).toBe(false);

    const noCivil = cardImageSet(defaults().filter((it) => !it.image.includes("civil-")));
    expect(assignExamImages(tests, () => "civil", noCivil)).toEqual(
      assignExamImages(tests, () => "civil"),
    );
  });
});
