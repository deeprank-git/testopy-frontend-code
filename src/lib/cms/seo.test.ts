import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { cachedSeo, savedSeo } from "./seo";

describe("savedSeo", () => {
  it("returns only the values an admin saved (trimmed), null for the rest", () => {
    expect(savedSeo({ title: "  About Testopy  " })).toEqual({
      title: "About Testopy",
      description: null,
    });
    expect(savedSeo({ title: "", description: "Hi" })).toEqual({ title: null, description: "Hi" });
  });

  it("is all null for nothing saved or junk", () => {
    expect(savedSeo(undefined)).toEqual({ title: null, description: null });
    expect(savedSeo({ title: 5 })).toEqual({ title: null, description: null });
  });
});

describe("cachedSeo", () => {
  it("reads the section's saved data from the query cache", () => {
    const qc = new QueryClient();
    qc.setQueryData(["site-content", "seo.about"], { description: "Saved" });
    expect(cachedSeo(qc, "seo.about")).toEqual({ title: null, description: "Saved" });
    expect(cachedSeo(qc, "seo.contact")).toEqual({ title: null, description: null });
  });
});
