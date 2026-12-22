import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import {
  alertSeo,
  articleSeo,
  breadcrumbJsonLd,
  canonicalHead,
  newsArticleJsonLd,
  examSeo,
  loadHeadData,
  pageHead,
  pageSeo,
  pdfSeo,
  plainExcerpt,
  prefetchPageData,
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
    const head = pageHead({ title: "x", path: "/study-material/সাধারণ" });
    expect(head.links[0].href).toBe(`https://testopy.com/study-material/${encodeURIComponent("সাধারণ")}`);
  });
  it("uses only images sharing apps display (PNG, JPEG, GIF)", () => {
    const img = (image: string) =>
      metaContent(pageHead({ title: "x", path: "/x", image }), "og:image");
    expect(img("https://api.testopy.com/uploads/a.webp")).toBeUndefined();
    expect(img("https://api.testopy.com/uploads/a.svg")).toBeUndefined();
    expect(img("https://api.testopy.com/uploads/a.JPG")).toBe(
      "https://api.testopy.com/uploads/a.JPG",
    );
    expect(img("https://x.in/a.jpeg?w=800")).toBe("https://x.in/a.jpeg?w=800");
  });
  it("leaves out the image (root default applies) and adds noindex when asked", () => {
    const head = pageHead({ title: "Not found", path: "/study-material/x", noindex: true });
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
  it("returns the item", async () => {
    expect(await loadHeadData(async () => ({ a: 1 }))).toEqual({ item: { a: 1 }, notFound: false });
  });
  it("reports a 404 and swallows other errors", async () => {
    const fail = (status: number) => async () => {
      throw Object.assign(new Error("x"), { response: { status } });
    };
    expect(await loadHeadData(fail(404))).toEqual({ item: null, notFound: true });
    expect(await loadHeadData(fail(500))).toEqual({ item: null, notFound: false });
  });
  it("treats an empty result as not found", async () => {
    expect(await loadHeadData(async () => null)).toEqual({ item: null, notFound: true });
  });
  it("gives up after the timeout, without marking the page not found", async () => {
    const slow = () => new Promise<number>((resolve) => setTimeout(() => resolve(1), 200));
    expect(await loadHeadData(slow, 20)).toEqual({ item: null, notFound: false });
  });
});

describe("structured data", () => {
  it("adds JSON-LD scripts, escaping < so a value cannot close the script", () => {
    const head = pageHead({
      title: "x",
      path: "/x",
      jsonLd: [{ "@type": "Thing", name: "</script><b>" }],
    });
    expect(head.scripts).toHaveLength(1);
    expect(head.scripts[0].type).toBe("application/ld+json");
    expect(head.scripts[0].children).not.toContain("</script>");
    expect(JSON.parse(head.scripts[0].children)).toEqual({
      "@context": "https://schema.org",
      "@type": "Thing",
      name: "</script><b>",
    });
  });
  it("breadcrumbs list absolute URLs in order", () => {
    expect(
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Exams", path: "/exams" },
      ]),
    ).toEqual({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://testopy.com/" },
        { "@type": "ListItem", position: 2, name: "Exams", item: "https://testopy.com/exams" },
      ],
    });
  });
  it("news article markup from an article", () => {
    const ld = newsArticleJsonLd(
      {
        title: "T",
        summary: "S",
        date: "2026-12-12T00:00:00.000Z",
        updatedAt: "2026-12-13T10:00:00.000Z",
      },
      "/current-affairs/1",
    );
    expect(ld).toMatchObject({
      "@type": "NewsArticle",
      headline: "T",
      description: "S",
      datePublished: "2026-12-12T00:00:00.000Z",
      dateModified: "2026-12-13T10:00:00.000Z",
      mainEntityOfPage: "https://testopy.com/current-affairs/1",
      publisher: { "@type": "Organization", name: "Testopy" },
    });
  });
});

describe("canonicalHead", () => {
  it("gives og:url and the canonical link for a list page", () => {
    expect(canonicalHead("/study-material")).toEqual({
      meta: [{ property: "og:url", content: "https://testopy.com/study-material" }],
      links: [{ rel: "canonical", href: "https://testopy.com/study-material" }],
    });
  });
});

describe("alertSeo", () => {
  const alert = {
    _id: "a",
    title: "SSC CGL Admit Card",
    type: "admit_card" as const,
    date: "2026-12-20T00:00:00.000Z",
    createdAt: "",
  };
  it("puts the type and date in the title", () => {
    expect(alertSeo(alert).title).toBe("SSC CGL Admit Card: Admit Card, 20 Dec 2026");
  });
  it("uses the description, else a generated one", () => {
    expect(alertSeo({ ...alert, description: "Download now" }).description).toBe("Download now");
    expect(alertSeo(alert).description).toMatch(/admit card on 20 Dec 2026/);
  });
});

describe("prefetchPageData", () => {
  it("loads every query into the cache and ignores failures", async () => {
    const qc = new QueryClient();
    await prefetchPageData(qc, [
      { queryKey: ["a"], queryFn: async () => 1 },
      {
        queryKey: ["b"],
        queryFn: async () => {
          throw new Error("down");
        },
      },
    ]);
    expect(qc.getQueryData(["a"])).toBe(1);
    expect(qc.getQueryData(["b"])).toBeUndefined();
  });
  it("stops waiting after the timeout", async () => {
    const qc = new QueryClient();
    const started = Date.now();
    await prefetchPageData(
      qc,
      [{ queryKey: ["slow"], queryFn: () => new Promise((r) => setTimeout(() => r(1), 500)) }],
      20,
    );
    expect(Date.now() - started).toBeLessThan(400);
  });
});
