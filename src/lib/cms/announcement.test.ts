import { describe, expect, it } from "vitest";
import { hashText, isAnnouncementVisible } from "./announcement";

const base = { enabled: true, text: "Exams open", startsAt: "", endsAt: "" };
// 15 June 2026, midday local time.
const now = new Date(2026, 5, 15, 12, 0, 0);

describe("isAnnouncementVisible", () => {
  it("hides a disabled or empty bar", () => {
    expect(isAnnouncementVisible({ ...base, enabled: false }, now, null)).toBe(false);
    expect(isAnnouncementVisible({ ...base, text: "  " }, now, null)).toBe(false);
  });
  it("shows an enabled bar with no dates", () => {
    expect(isAnnouncementVisible(base, now, null)).toBe(true);
  });
  it("waits for the start date", () => {
    expect(isAnnouncementVisible({ ...base, startsAt: "2026-06-16" }, now, null)).toBe(false);
    expect(isAnnouncementVisible({ ...base, startsAt: "2026-06-15" }, now, null)).toBe(true);
  });
  it("shows through the whole end date, then hides", () => {
    expect(isAnnouncementVisible({ ...base, endsAt: "2026-06-15" }, now, null)).toBe(true);
    const lateEvening = new Date(2026, 5, 15, 23, 59);
    expect(isAnnouncementVisible({ ...base, endsAt: "2026-06-15" }, lateEvening, null)).toBe(true);
    expect(isAnnouncementVisible({ ...base, endsAt: "2026-06-14" }, now, null)).toBe(false);
  });
  it("ignores a date it can't read", () => {
    expect(isAnnouncementVisible({ ...base, startsAt: "soon" }, now, null)).toBe(true);
  });
  it("stays hidden for a visitor who dismissed this text", () => {
    expect(isAnnouncementVisible(base, now, hashText("Exams open"))).toBe(false);
  });
  it("shows again when the text changes after a dismissal", () => {
    expect(
      isAnnouncementVisible({ ...base, text: "Results out" }, now, hashText("Exams open")),
    ).toBe(true);
  });
});

describe("hashText", () => {
  it("is stable and differs for different text", () => {
    expect(hashText("a")).toBe(hashText("a"));
    expect(hashText("a")).not.toBe(hashText("b"));
  });
});
