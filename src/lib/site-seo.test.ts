import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";

vi.mock("@/services/settingService", () => ({ getSettings: vi.fn() }));

import { getSettings } from "@/services/settingService";
import { loadSiteSeo, seoMeta, siteSeo } from "./site-seo";

describe("siteSeo", () => {
  it("returns the saved title and description", () => {
    expect(
      siteSeo({
        success: true,
        data: { seo: { metaTitle: " My title ", metaDescription: "Desc" } },
      }),
    ).toEqual({ title: "My title", description: "Desc" });
  });

  it("returns null for empty, blank or missing values", () => {
    const none = { title: null, description: null };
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
    expect(await loadSiteSeo(qc)).toEqual({ title: "T", description: "D" });
    expect(qc.getQueryData(["site-settings"])).toBeTruthy();
  });

  it("falls back to nulls when the API fails", async () => {
    vi.mocked(getSettings).mockRejectedValueOnce(new Error("down"));
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    expect(await loadSiteSeo(qc)).toEqual({ title: null, description: null });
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
