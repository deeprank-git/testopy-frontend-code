import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";

vi.mock("@/services/settingService", () => ({ getSettings: vi.fn() }));
vi.mock("@/services/mediaService", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/mediaService")>()),
  resolveMediaUrl: (url: string) => `https://api.example.com${url}`,
}));

import { getSettings } from "@/services/settingService";
import { loadSiteSeo, seoMeta, shareImageUrl, siteSeo } from "./site-seo";

describe("siteSeo", () => {
  it("returns the saved title and description", () => {
    expect(
      siteSeo({
        success: true,
        data: { seo: { metaTitle: " My title ", metaDescription: "Desc" } },
      }),
    ).toEqual({ title: "My title", description: "Desc", image: null });
  });

  it("returns null for empty, blank or missing values", () => {
    const none = { title: null, description: null, image: null };
    expect(
      siteSeo({ success: true, data: { seo: { metaTitle: "  ", metaDescription: "" } } }),
    ).toEqual(none);
    expect(siteSeo({ success: true, data: {} })).toEqual(none);
    expect(siteSeo(undefined)).toEqual(none);
    expect(siteSeo({ success: true, data: { seo: { metaTitle: 5 } } })).toEqual(none);
  });
});

describe("loadSiteSeo", () => {
  it("loads the settings into the cache and returns the SEO values", async () => {
    vi.mocked(getSettings).mockResolvedValueOnce({
      success: true,
      data: { seo: { metaTitle: "T", metaDescription: "D" } },
    });
    const qc = new QueryClient();
    expect(await loadSiteSeo(qc)).toEqual({ title: "T", description: "D", image: null });
    expect(qc.getQueryData(["site-settings"])).toBeTruthy();
  });

  it("falls back to nulls when the API fails", async () => {
    vi.mocked(getSettings).mockRejectedValueOnce(new Error("down"));
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    expect(await loadSiteSeo(qc)).toEqual({ title: null, description: null, image: null });
  });
});

describe("seoMeta", () => {
  const fallback = {
    title: "Page title",
    description: "Page description",
    og: { title: "Share title", description: "Share description" },
  };
  const get = (meta: ReturnType<typeof seoMeta>, key: string) =>
    meta.find((m) => ("name" in m && m.name === key) || ("property" in m && m.property === key));

  it("uses the page's own texts when nothing is saved", () => {
    const meta = seoMeta({ title: null, description: null }, fallback);
    expect(meta[0]).toEqual({ title: "Page title" });
    expect(get(meta, "description")).toMatchObject({ content: "Page description" });
    expect(get(meta, "og:title")).toMatchObject({ content: "Share title" });
    expect(get(meta, "twitter:description")).toMatchObject({ content: "Share description" });
  });

  it("puts the saved values in every title and description tag", () => {
    const meta = seoMeta({ title: "Saved", description: "Saved desc" }, fallback);
    expect(meta[0]).toEqual({ title: "Saved" });
    for (const key of ["og:title", "twitter:title"]) {
      expect(get(meta, key)).toMatchObject({ content: "Saved" });
    }
    for (const key of ["description", "og:description", "twitter:description"]) {
      expect(get(meta, key)).toMatchObject({ content: "Saved desc" });
    }
  });

  it("mixes a saved title with the page's description", () => {
    const meta = seoMeta({ title: "Saved", description: null }, fallback);
    expect(get(meta, "og:title")).toMatchObject({ content: "Saved" });
    expect(get(meta, "og:description")).toMatchObject({ content: "Share description" });
  });

  it("works without loader data", () => {
    expect(seoMeta(undefined, fallback)[0]).toEqual({ title: "Page title" });
  });
});

describe("shareImageUrl", () => {
  it("serves uploaded files from the API host", () => {
    expect(shareImageUrl("/uploads/share.png")).toBe("https://api.example.com/uploads/share.png");
  });

  it("keeps full URLs", () => {
    expect(shareImageUrl(" https://cdn.example.com/a.JPG?v=2 ")).toBe(
      "https://cdn.example.com/a.JPG?v=2",
    );
  });

  it("drops formats sharing apps don't show, relative paths and empty values", () => {
    for (const value of ["/uploads/a.webp", "https://x.com/a.svg", "a.png", "", "  ", null, 3]) {
      expect(shareImageUrl(value)).toBeNull();
    }
  });

  it("is returned by siteSeo", () => {
    expect(siteSeo({ data: { seo: { ogImage: "/uploads/s.jpg" } } }).image).toBe(
      "https://api.example.com/uploads/s.jpg",
    );
  });
});
