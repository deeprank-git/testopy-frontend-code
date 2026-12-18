import { describe, expect, it } from "vitest";
import { cleanLinkHref } from "./link-href";

describe("cleanLinkHref", () => {
  it("keeps site paths, web addresses, mailto and tel", () => {
    expect(cleanLinkHref(" /exams ")).toBe("/exams");
    expect(cleanLinkHref("https://example.com/a")).toBe("https://example.com/a");
    expect(cleanLinkHref("mailto:a@b.co")).toBe("mailto:a@b.co");
    expect(cleanLinkHref("tel:+911234")).toBe("tel:+911234");
  });

  it("adds https:// to a bare domain", () => {
    expect(cleanLinkHref("example.com/x")).toBe("https://example.com/x");
  });

  it("refuses scripts, protocol-relative links and junk", () => {
    expect(cleanLinkHref("javascript:alert(1)")).toBeNull();
    expect(cleanLinkHref("//evil.com")).toBeNull();
    expect(cleanLinkHref("hello there")).toBeNull();
    expect(cleanLinkHref("  ")).toBeNull();
  });
});
