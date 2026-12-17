import { describe, expect, it } from "vitest";
import {
  parsePdfSearch,
  toPdfQueryParams,
  withPdfFilter,
  formatBytes,
  formatCount,
  contentTypeLabel,
  languageLabel,
  PDF_PAGE_SIZE,
} from "./study-material";

describe("parsePdfSearch", () => {
  it("keeps valid values and drops junk", () => {
    expect(
      parsePdfSearch({
        q: " gk ",
        category: "abc",
        language: "bn",
        contentType: "pyq",
        year: "2026",
        sort: "downloads",
        page: "3",
        junk: 1,
      }),
    ).toEqual({
      q: "gk",
      category: "abc",
      language: "bn",
      contentType: "pyq",
      year: 2026,
      sort: "downloads",
      page: 3,
    });
  });
  it("drops invalid enums, years and pages", () => {
    expect(
      parsePdfSearch({
        language: "fr",
        contentType: "x",
        sort: "x",
        year: "abc",
        page: "0",
        q: "  ",
      }),
    ).toEqual({});
  });
  it("omits default sort and page 1", () => {
    expect(parsePdfSearch({ sort: "latest", page: 1 })).toEqual({});
  });
});

describe("toPdfQueryParams", () => {
  it("adds page size and page", () => {
    expect(toPdfQueryParams({ language: "en" })).toEqual({
      language: "en",
      page: 1,
      limit: PDF_PAGE_SIZE,
    });
  });
});

describe("withPdfFilter", () => {
  it("sets a filter and resets page", () => {
    expect(withPdfFilter({ page: 4, q: "x" }, "language", "bn")).toEqual({
      q: "x",
      language: "bn",
    });
  });
  it("toggles the same value off", () => {
    expect(withPdfFilter({ language: "bn", page: 2 }, "language", "bn")).toEqual({});
  });
  it("coerces year to a number", () => {
    expect(withPdfFilter({}, "year", "2026")).toEqual({ year: 2026 });
  });
});

describe("formatting", () => {
  it("formats bytes", () => {
    expect(formatBytes(0)).toBe("—");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2.6 * 1024 * 1024)).toBe("2.6 MB");
    expect(formatBytes(150 * 1024)).toBe("150 KB");
  });
  it("formats counts", () => {
    expect(formatCount(999)).toBe("999");
    expect(formatCount(1633)).toBe("1.6K");
    expect(formatCount(2_500_000)).toBe("2.5M");
  });
  it("labels enums", () => {
    expect(contentTypeLabel("pyq")).toBe("PYQs (Previous Year)");
    expect(contentTypeLabel("zzz")).toBe("zzz");
    expect(languageLabel("bn")).toBe("Bengali");
  });
});
