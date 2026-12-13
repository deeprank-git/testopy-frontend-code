import { describe, expect, it } from "vitest";
import { formatCount } from "./stats";

describe("formatCount", () => {
  it("shows small numbers exactly", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(23)).toBe("23");
    expect(formatCount(999)).toBe("999");
  });

  it("uses K / L / Cr and never rounds up", () => {
    expect(formatCount(1000)).toBe("1K");
    expect(formatCount(1917)).toBe("1.9K+");
    expect(formatCount(1999)).toBe("1.9K+");
    expect(formatCount(240000)).toBe("2.4L");
    expect(formatCount(12_345_678)).toBe("1.2Cr+");
  });

  it("shows a dash while there is no number", () => {
    expect(formatCount(undefined)).toBe("—");
    expect(formatCount(null)).toBe("—");
  });
});
