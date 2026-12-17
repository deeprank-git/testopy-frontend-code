import { describe, expect, it } from "vitest";
import { seriesLogo, seriesLogoUrl } from "./series-logo";

describe("seriesLogo", () => {
  it("prefers the API's logo (own or category), then the series' own image", () => {
    expect(seriesLogo({ logo: "/uploads/cat.png", image: "" })).toBe("/uploads/cat.png");
    expect(seriesLogo({ logo: "/uploads/own.png", image: "/uploads/own.png" })).toBe(
      "/uploads/own.png",
    );
    expect(seriesLogo({ image: "/uploads/own.png" })).toBe("/uploads/own.png");
  });

  it("is undefined when there is nothing to show", () => {
    expect(seriesLogo({ logo: "", image: "" })).toBeUndefined();
    expect(seriesLogo(null)).toBeUndefined();
    expect(seriesLogoUrl(undefined)).toBeUndefined();
  });

  it("resolves to a full uploads URL", () => {
    expect(seriesLogoUrl({ logo: "/uploads/cat.png" })).toMatch(/\/uploads\/cat\.png$/);
  });
});
