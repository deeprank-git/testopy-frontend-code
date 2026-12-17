import { describe, expect, it } from "vitest";
import { collectSitemapEntries, robotsTxt, siteOrigin, sitemapXml } from "./seo";

describe("siteOrigin", () => {
  it("prefers SITE_URL, without a trailing slash", () => {
    expect(
      siteOrigin(new Request("http://localhost:5005/sitemap.xml"), "https://testopy.com/"),
    ).toBe("https://testopy.com");
  });
  it("otherwise uses the proxy's forwarded host and protocol", () => {
    const req = new Request("http://localhost:5005/sitemap.xml", {
      headers: { "x-forwarded-proto": "https", "x-forwarded-host": "testopy.com" },
    });
    expect(siteOrigin(req)).toBe("https://testopy.com");
  });
  it("falls back to the request's own origin", () => {
    expect(siteOrigin(new Request("http://localhost:8080/robots.txt"))).toBe(
      "http://localhost:8080",
    );
  });
});

describe("robotsTxt", () => {
  it("allows the site, keeps crawlers out of private areas and names the sitemap", () => {
    const txt = robotsTxt("https://testopy.com");
    expect(txt).toMatch(/^User-agent: \*$/m);
    for (const p of ["/admin-dashboard", "/dashboard", "/test/", "/result/", "/auth"])
      expect(txt).toContain(`Disallow: ${p}`);
    expect(txt).toMatch(/^Sitemap: https:\/\/testopy\.com\/sitemap\.xml$/m);
  });
});

describe("sitemapXml", () => {
  it("writes absolute, escaped URLs with optional lastmod", () => {
    const xml = sitemapXml("https://testopy.com", [
      { path: "/" },
      { path: "/study-material/a&b", lastmod: "2026-12-01T10:00:00.000Z" },
    ]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain("<loc>https://testopy.com/</loc>");
    expect(xml).toContain(
      "<loc>https://testopy.com/study-material/a&amp;b</loc><lastmod>2026-12-01</lastmod>",
    );
  });
});

describe("collectSitemapEntries", () => {
  const api = (routes: Record<string, unknown>) => async (path: string) => {
    const key = Object.keys(routes).find((k) => path.startsWith(k));
    if (!key) throw new Error(`unexpected ${path}`);
    return routes[key];
  };

  it("lists public pages and live content, skipping exams in hidden categories", async () => {
    const entries = await collectSitemapEntries(
      api({
        "/categories": { data: [{ _id: "c1" }] },
        "/test-series": {
          data: [
            { _id: "s1", category: { _id: "c1" }, updatedAt: "2026-12-01" },
            { _id: "s2", category: { _id: "hidden" } },
          ],
        },
        "/pdfs": { data: [{ slug: "cgl-paper" }], pages: 1 },
        "/typing-tests": { data: [{ slug: "ssc-english" }], pages: 1 },
        "/current-affairs": { data: [{ _id: "a1", date: "2026-12-10" }] },
        "/exam-alerts": {
          data: [
            { _id: "6a87506728f2f81710d4187b", title: "SSC CGL Result", date: "2099-01-01" },
            { _id: "6a87506728f2f81710d4187c", title: "Old Result", date: "2020-01-01" },
          ],
        },
      }),
    );
    const paths = entries.map((e) => e.path);
    expect(paths).toEqual(
      expect.arrayContaining(["/", "/exams", "/study-material", "/about-us", "/pages/privacy-policy"]),
    );
    expect(paths).toEqual(
      expect.arrayContaining([
        "/exams/s1",
        "/study-material/cgl-paper",
        "/typing-test/ssc-english",
        "/current-affairs/a1",
        "/exam-info/ssc-cgl-result-6a87506728f2f81710d4187b",
      ]),
    );
    expect(paths).not.toContain("/exams/s2");
    expect(paths).not.toContain("/exam-info/old-result-6a87506728f2f81710d4187c");
    expect(paths).not.toContain("/auth");
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("reads every page of paged lists", async () => {
    const seen: string[] = [];
    const entries = await collectSitemapEntries(async (path) => {
      seen.push(path);
      if (path.startsWith("/pdfs")) {
        const page = Number(new URLSearchParams(path.split("?")[1]).get("page"));
        return { data: [{ slug: `p${page}` }], pages: 3 };
      }
      return { data: [] };
    });
    expect(entries.filter((e) => e.path.startsWith("/study-material/")).map((e) => e.path)).toEqual([
      "/study-material/p1",
      "/study-material/p2",
      "/study-material/p3",
    ]);
  });

  it("asks for article summaries only, not each article's full text", async () => {
    const seen: string[] = [];
    await collectSitemapEntries(async (path) => {
      seen.push(path);
      return { data: [] };
    });
    const articles = seen.find((p) => p.startsWith("/current-affairs"));
    expect(new URLSearchParams(articles?.split("?")[1]).get("fields")).toBe("summary");
  });

  it("still lists the fixed pages when the API is down", async () => {
    const entries = await collectSitemapEntries(async () => {
      throw new Error("down");
    });
    expect(entries.map((e) => e.path)).toContain("/exams");
  });
});
