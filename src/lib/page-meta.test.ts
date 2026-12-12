import { describe, expect, it } from "vitest";
import {
  articleSeo,
  examSeo,
  loadHeadData,
  pageHead,
  pageSeo,
  pdfSeo,
  plainExcerpt,
  typingSeo,
} from "./page-meta";

const metaContent = (head: ReturnType<typeof pageHead>, key: string) =>
  head.meta
    .filter((m) => "content" in m)
    .find((m) => ("name" in m && m.name === key) || ("property" in m && m.property === key))
    ?.content;

describe("plainExcerpt", () => {
  it("strips HTML, decodes entities and collapses whitespace", () => {
    expect(plainExcerpt("<p>Hello&nbsp;<b>world</b> &amp; friends</p>\n\n<p>Bye</p>")).toBe(
      "Hello world & friends Bye",
    );
  });
  it("cuts long text at a word boundary with an ellipsis", () => {
    const out = plainExcerpt("word ".repeat(60), 30);
    expect(out.length).toBeLessThanOrEqual(30);
    expect(out.endsWith("…")).toBe(true);
    expect(out).not.toMatch(/wor…$/);
  });
  it("returns an empty string for non-text input", () => {
    expect(plainExcerpt(undefined)).toBe("");
    expect(plainExcerpt({ blocks: [] })).toBe("");
  });
});

describe("pageHead", () => {
  it("builds title, description, social tags and the canonical link", () => {
    const head = pageHead({
      title: "SSC CGL",
      description: "Mock tests",
      path: "/exams/abc",
      image: "https://api.testopy.com/uploads/x.png",
      type: "article",
    });
    expect(head.meta).toContainEqual({ title: "SSC CGL | Testopy" });
    expect(metaContent(head, "description")).toBe("Mock tests");
    expect(metaContent(head, "og:title")).toBe("SSC CGL | Testopy");
    expect(metaContent(head, "og:description")).toBe("Mock tests");
    expect(metaContent(head, "twitter:description")).toBe("Mock tests");
    expect(metaContent(head, "og:url")).toBe("https://testopy.com/exams/abc");
    expect(metaContent(head, "og:type")).toBe("article");
    expect(metaContent(head, "og:image")).toBe("https://api.testopy.com/uploads/x.png");
    expect(metaContent(head, "twitter:image")).toBe("https://api.testopy.com/uploads/x.png");
    expect(head.links).toEqual([{ rel: "canonical", href: "https://testopy.com/exams/abc" }]);
  });
  it("encodes non-ASCII paths in the canonical URL", () => {
    const head = pageHead({ title: "x", path: "/pdfs/সাধারণ" });
    expect(head.links[0].href).toBe(`https://testopy.com/pdfs/${encodeURIComponent("সাধারণ")}`);
  });
  it("leaves out the image (root default applies) and adds noindex when asked", () => {
    const head = pageHead({ title: "Not found", path: "/pdfs/x", noindex: true });
    expect(metaContent(head, "og:image")).toBeUndefined();
    expect(metaContent(head, "robots")).toBe("noindex");
  });
});

describe("content builders", () => {
  it("exam: name, description, logo", () => {
    const seo = examSeo({ name: "SSC CGL", description: "<p>Combined Graduate Level</p>" });
    expect(seo.title).toBe("SSC CGL: Mock Tests, Syllabus & Exam Dates");
    expect(seo.description).toBe("Combined Graduate Level");
  });
  it("exam: falls back to a generated description", () => {
    expect(examSeo({ name: "RRB NTPC" }).description).toMatch(/RRB NTPC/);
  });
  it("article: prefers the summary, else the content", () => {
    expect(articleSeo({ title: "T", summary: "S", content: "C" }).description).toBe("S");
    expect(articleSeo({ title: "T", content: "<p>C</p>" }).description).toBe("C");
    expect(articleSeo({ title: "T" }).type).toBe("article");
  });
  it("pdf and typing: title and description, with a fallback description", () => {
    expect(pdfSeo({ title: "GK Notes", description: "" }).description).toMatch(/GK Notes/);
    expect(typingSeo({ title: "SSC Typing", description: "Practise" }).description).toBe(
      "Practise",
    );
  });
  it("page: text content only", () => {
    expect(pageSeo({ title: "About", content: "We help" }).description).toBe("We help");
    expect(pageSeo({ title: "About", content: { blocks: [] } }).description).toBe("");
  });
});

describe("loadHeadData", () => {
  it("does nothing in the browser", async () => {
    let called = false;
    const out = await loadHeadData(async () => {
      called = true;
      return 1;
    }, false);
    expect(out).toBeNull();
    expect(called).toBe(false);
  });
  it("returns the item on the server", async () => {
    expect(await loadHeadData(async () => ({ a: 1 }), true)).toEqual({
      item: { a: 1 },
      notFound: false,
    });
  });
  it("reports a 404 and swallows other errors", async () => {
    const fail = (status: number) => async () => {
      throw Object.assign(new Error("x"), { response: { status } });
    };
    expect(await loadHeadData(fail(404), true)).toEqual({ item: null, notFound: true });
    expect(await loadHeadData(fail(500), true)).toEqual({ item: null, notFound: false });
  });
  it("treats an empty result as not found", async () => {
    expect(await loadHeadData(async () => null, true)).toEqual({ item: null, notFound: true });
  });
});
