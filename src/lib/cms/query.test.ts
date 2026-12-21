import { beforeEach, describe, expect, it, vi } from "vitest";

const getContent = vi.fn();
vi.mock("@/services/contentService", () => ({ getContent: (keys: string[]) => getContent(keys) }));

const { loadContentKey } = await import("./query");

beforeEach(() => {
  getContent.mockReset();
});

describe("loadContentKey", () => {
  it("fetches keys asked for together in one request", async () => {
    getContent.mockResolvedValue({ data: { a: { t: 1 }, b: {} } });
    const [a, b] = await Promise.all([loadContentKey("a"), loadContentKey("b")]);
    expect(getContent).toHaveBeenCalledTimes(1);
    expect(getContent.mock.calls[0][0].sort()).toEqual(["a", "b"]);
    expect(a).toEqual({ t: 1 });
    expect(b).toEqual({});
  });

  it("treats a missing content API (404) as nothing saved, so pages use the built-in text", async () => {
    getContent.mockRejectedValue({ response: { status: 404 } });
    await expect(loadContentKey("a")).resolves.toEqual({});
  });

  it("fails every key of a batch on other errors (React Query retries)", async () => {
    getContent.mockRejectedValue(new Error("down"));
    const results = await Promise.allSettled([loadContentKey("a"), loadContentKey("b")]);
    expect(results.map((r) => r.status)).toEqual(["rejected", "rejected"]);
  });

  it("splits a large batch at the API's 50-key limit", async () => {
    getContent.mockImplementation(async (keys: string[]) => ({
      data: Object.fromEntries(keys.map((k) => [k, {}])),
    }));
    await Promise.all(Array.from({ length: 60 }, (_, i) => loadContentKey(`k${i}`)));
    expect(getContent.mock.calls.map((c) => c[0].length)).toEqual([50, 10]);
  });
});
