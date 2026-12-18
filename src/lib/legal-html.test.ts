// "Start from current text" in the Pages admin turns the built-in legal pages
// into editor HTML. Rendering them must not need React Query or the router
// (no QueryClientProvider / RouterProvider there): a hook or <Link> added to
// these pages makes this test fail rather than the admin button.
import { describe, expect, it } from "vitest";
import { legalPageHtml } from "./legal-html";

describe("legalPageHtml", () => {
  it("renders the privacy policy with numbered headings and the email", () => {
    const html = legalPageHtml("privacy-policy", "help@example.com")!;
    expect(html).toContain("<h2>1. Information We Collect</h2>");
    expect(html).toContain("<h2>11. Contact Us</h2>");
    expect(html).toContain('<a href="mailto:help@example.com">help@example.com</a>');
    expect(html).toContain("<strong>Account details:</strong>");
    expect(html).toContain("Last updated:");
  });

  it("renders the terms, linking to Contact Us when no email is set", () => {
    const html = legalPageHtml("terms-and-conditions", "")!;
    expect(html).toContain("<h2>1. Acceptance of Terms</h2>");
    expect(html).toContain('<a href="/contact-us">our Contact Us page</a>');
  });

  it("drops styling classes and the page title (the page shows its own)", () => {
    const html = legalPageHtml("privacy-policy", "a@b.co")!;
    expect(html).not.toContain("class=");
    expect(html).not.toContain("<h1");
  });

  it("returns null for other pages", () => {
    expect(legalPageHtml("refund-policy", "a@b.co")).toBeNull();
  });
});
