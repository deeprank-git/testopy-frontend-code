import { describe, expect, it } from "vitest";
import { fillToken, splitToken } from "./template";

describe("fillToken", () => {
  it("replaces the token and tidies the spaces when it is empty", () => {
    expect(fillToken("Explore all {count} exams", "count", "1,234")).toBe(
      "Explore all 1,234 exams",
    );
    expect(fillToken("Explore all {count} exams", "count", "")).toBe("Explore all exams");
  });
  it("leaves text without the token alone", () => {
    expect(fillToken("Explore exams", "count", "5")).toBe("Explore exams");
  });
});

describe("splitToken", () => {
  it("splits around the first token", () => {
    expect(splitToken("We'll reply to {email} soon.", "email")).toEqual([
      "We'll reply to ",
      " soon.",
    ]);
  });
  it("returns null when the admin removed the token", () => {
    expect(splitToken("We'll reply soon.", "email")).toBeNull();
  });
});
