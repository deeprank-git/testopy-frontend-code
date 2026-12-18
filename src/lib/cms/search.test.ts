import { describe, expect, it } from "vitest";
import { testDef as def } from "./test-fixtures";
import { sectionMatches } from "./search";

describe("sectionMatches", () => {
  it("an empty query matches everything", () => {
    expect(sectionMatches(def, undefined, "  ")).toBe(true);
  });
  it("matches the label and field labels, ignoring case", () => {
    expect(sectionMatches(def, undefined, "test")).toBe(true);
    expect(sectionMatches(def, undefined, "TILES")).toBe(true);
  });
  it("matches default text, including list items", () => {
    expect(sectionMatches(def, undefined, "default title")).toBe(true);
    expect(sectionMatches(def, undefined, "t2")).toBe(true);
  });
  it("matches saved text, including list items", () => {
    expect(sectionMatches(def, { title: "Brand new words" }, "new words")).toBe(true);
    expect(sectionMatches(def, { items: [{ q: "Refunds?" }] }, "refund")).toBe(true);
  });
  it("does not match unrelated text", () => {
    expect(sectionMatches(def, { title: "Hello" }, "zebra")).toBe(false);
  });
});
