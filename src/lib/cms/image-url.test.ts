import { describe, expect, it, vi } from "vitest";

vi.mock("@/services/mediaService", () => ({
  resolveMediaUrl: (u: string) => `https://api.example.com${u}`,
}));

const { cmsImageUrl } = await import("./image-url");

describe("cmsImageUrl", () => {
  it("sends uploads through the API media origin", () => {
    expect(cmsImageUrl("/uploads/a.png")).toBe("https://api.example.com/uploads/a.png");
  });
  it("leaves site images, full links and empty values alone", () => {
    expect(cmsImageUrl("/images/home/x.webp")).toBe("/images/home/x.webp");
    expect(cmsImageUrl("https://cdn.example.com/a.png")).toBe("https://cdn.example.com/a.png");
    expect(cmsImageUrl("")).toBe("");
  });
});
