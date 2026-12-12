import { describe, expect, it } from "vitest";
import { normalizeMobile } from "./mobile";

describe("normalizeMobile", () => {
  it.each([
    ["9876543210", "9876543210"],
    ["+91 98765 43210", "9876543210"],
    ["919876543210", "9876543210"],
    ["09876543210", "9876543210"],
    ["98765-43210", "9876543210"],
  ])("accepts %s", (input, out) => {
    expect(normalizeMobile(input)).toBe(out);
  });

  it.each(["", "12345", "5876543210", "98765432101", "98765abcde", "+1 415 555 0100"])(
    "rejects %p",
    (input) => {
      expect(normalizeMobile(input)).toBeNull();
    },
  );
});
