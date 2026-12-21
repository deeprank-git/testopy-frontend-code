import { describe, expect, it } from "vitest";
import { pageBody, shownBody, textToHtml } from "./page-content";

describe("pageBody", () => {
  it("treats editor HTML as html", () => {
    expect(pageBody("<h2>Refunds</h2><p>Within 7 days.</p>")).toEqual({
      kind: "html",
      value: "<h2>Refunds</h2><p>Within 7 days.</p>",
    });
  });

  it("keeps older plain-text pages as text (shown with their line breaks)", () => {
    expect(pageBody("Line one\nLine two & more")).toEqual({
      kind: "text",
      value: "Line one\nLine two & more",
    });
    expect(pageBody("1 < 2 is true")).toEqual({ kind: "text", value: "1 < 2 is true" });
  });

  it("calls whitespace, an empty editor and missing content empty", () => {
    for (const v of ["", "   ", "<p></p>", "<p> <br></p>", null, undefined])
      expect(pageBody(v)).toEqual({ kind: "empty" });
  });

  it("shows structured content as text, as before", () => {
    expect(pageBody({ blocks: [] })).toEqual({ kind: "text", value: '{"blocks":[]}' });
  });
});

describe("textToHtml", () => {
  it("turns blank-line paragraphs into <p> and single breaks into <br>", () => {
    expect(textToHtml("One\nstill one\n\nTwo")).toBe("<p>One<br>still one</p><p>Two</p>");
  });

  it("escapes markup characters", () => {
    expect(textToHtml('1 < 2 & "x"')).toBe("<p>1 &lt; 2 &amp; &quot;x&quot;</p>");
  });

  it("gives empty text no paragraphs", () => {
    expect(textToHtml("  \n ")).toBe("");
  });
});

describe("shownBody", () => {
  const html = "<h2>Refunds</h2><p>Within 7 days.</p>";

  it("shows any page's content when it was saved as html", () => {
    expect(shownBody("privacy-policy", { content: html, format: "html" })).toEqual({
      kind: "html",
      value: html,
    });
    expect(shownBody("refund-policy", { content: html, format: "html" }).kind).toBe("html");
  });

  it("ignores older records (no format) of built-in pages, so the built-in text shows", () => {
    expect(shownBody("privacy-policy", { content: html })).toEqual({ kind: "empty" });
    expect(shownBody("terms-and-conditions", { content: "Plain old text" })).toEqual({
      kind: "empty",
    });
  });

  it("shows older records of other pages as plain text, as the old site did (never unsanitized HTML)", () => {
    const evil = "<p>Hi</p><script>alert(1)</script>";
    expect(shownBody("refund-policy", { content: evil })).toEqual({ kind: "text", value: evil });
    expect(shownBody("refund-policy", { content: "Plain\ntext" })).toEqual({
      kind: "text",
      value: "Plain\ntext",
    });
    expect(shownBody("refund-policy", { content: "   " })).toEqual({ kind: "empty" });
  });

  it("treats html-format content as html even without tags (it is escaped text)", () => {
    expect(shownBody("disclaimer", { content: "Fish &amp; chips", format: "html" })).toEqual({
      kind: "html",
      value: "Fish &amp; chips",
    });
  });

  it("is empty for no page", () => {
    expect(shownBody("privacy-policy", null)).toEqual({ kind: "empty" });
  });
});
