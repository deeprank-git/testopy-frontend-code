import { describe, expect, it } from "vitest";
import {
  LAYOUTS_BY_LANGUAGE,
  LAYOUT_LABELS,
  formatClock,
  formatDuration,
  parseTypingSearch,
} from "./types";

describe("formatDuration", () => {
  it("formats minutes and seconds", () => {
    expect(formatDuration(600)).toBe("10 min");
    expect(formatDuration(90)).toBe("1 min 30 sec");
    expect(formatDuration(45)).toBe("45 sec");
    expect(formatDuration(-3)).toBe("0 sec");
  });
});

describe("formatClock", () => {
  it("pads and rounds up", () => {
    expect(formatClock(545)).toBe("09:05");
    expect(formatClock(0.2)).toBe("00:01");
    expect(formatClock(-1)).toBe("00:00");
  });
});

describe("parseTypingSearch", () => {
  it("keeps valid params only", () => {
    expect(parseTypingSearch({ language: "bn", q: "  ssc " })).toEqual({
      language: "bn",
      q: "ssc",
    });
    expect(parseTypingSearch({ language: "fr", q: "  " })).toEqual({});
  });
});

describe("layouts", () => {
  it("labels every layout each language allows", () => {
    for (const layouts of Object.values(LAYOUTS_BY_LANGUAGE)) {
      for (const l of layouts) expect(LAYOUT_LABELS[l]).toBeTruthy();
    }
  });
});

describe("typingRules", () => {
  it("describes the layout, backspace and pass rule", async () => {
    const { typingRules } = await import("./rules");
    const rules = typingRules({
      durationSeconds: 600,
      keyboardLayout: "remington_gail",
      language: "hi",
      allowBackspace: false,
      targetWpm: 20,
      passAccuracy: 85,
    });
    expect(rules[0]).toContain("10 min");
    expect(rules[1]).toContain("Remington GAIL");
    expect(rules[2]).toMatch(/disabled/);
    expect(rules[4]).toContain("20 net words per minute with 85%");
  });
});

describe("typingRules minimum time", () => {
  it("asks for a minute, or the whole test when shorter", async () => {
    const { typingRules } = await import("./rules");
    const base = {
      keyboardLayout: "qwerty",
      language: "en",
      allowBackspace: true,
      targetWpm: 20,
      passAccuracy: 90,
    } as const;
    expect(typingRules({ ...base, durationSeconds: 600 })[5]).toContain("at least 1 minute");
    expect(typingRules({ ...base, durationSeconds: 45 })[5]).toContain("at least 45 sec");
  });
});
