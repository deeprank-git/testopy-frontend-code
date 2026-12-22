import { describe, expect, it } from "vitest";
import { hashText, isAnnouncementVisible } from "./announcement";

const base = { enabled: true, text: "Exams open", startsAt: "", endsAt: "" };
// 15 June 2026, midday India time (UTC+5:30).
const now = new Date("2026-06-15T12:00:00+05:30");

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
    const lateEvening = new Date("2026-06-15T23:59:00+05:30");
    expect(isAnnouncementVisible({ ...base, endsAt: "2026-06-15" }, lateEvening, null)).toBe(true);
    expect(isAnnouncementVisible({ ...base, endsAt: "2026-06-14" }, now, null)).toBe(false);
  });
  it("uses India time on any machine, so the server and the browser agree", () => {
    // 00:30 on 15 June in India is still 14 June in UTC (where servers run).
    const earlyIst = new Date("2026-06-14T19:00:00Z");
    expect(isAnnouncementVisible({ ...base, startsAt: "2026-06-15" }, earlyIst, null)).toBe(true);
    expect(isAnnouncementVisible({ ...base, endsAt: "2026-06-14" }, earlyIst, null)).toBe(false);
    // 23:00 on 15 June UTC is already 16 June in India.
    const lateUtc = new Date("2026-06-15T23:00:00Z");
    expect(isAnnouncementVisible({ ...base, endsAt: "2026-06-15" }, lateUtc, null)).toBe(false);
    expect(isAnnouncementVisible({ ...base, startsAt: "2026-06-16" }, lateUtc, null)).toBe(true);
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
