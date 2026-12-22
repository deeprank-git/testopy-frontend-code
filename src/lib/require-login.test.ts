import { beforeEach, describe, expect, it, vi } from "vitest";
import { isRedirect } from "@tanstack/react-router";

const store = vi.hoisted(() => ({ token: null as string | null, user: null as unknown }));
vi.mock("@/lib/auth-store", () => ({
  getToken: () => store.token,
  getUser: () => store.user,
}));

import { requireLogin } from "./require-login";

describe("requireLogin", () => {
  beforeEach(() => {
    store.token = null;
    store.user = null;
  });

  it("redirects a guest to login, coming back to the page they asked for", () => {
    let thrown: unknown;
    try {
      requireLogin("/typing-test/ssc-cgl/test");
    } catch (e) {
      thrown = e;
    }
    expect(isRedirect(thrown)).toBe(true);
    const { options } = thrown as { options: { to: string; search: unknown } };
    expect(options.to).toBe("/auth");
    expect(options.search).toEqual({ mode: "login", redirect: "/typing-test/ssc-cgl/test" });
  });

  it("redirects when the token is present but the user is missing", () => {
    store.token = "t";
    expect(() => requireLogin("/x")).toThrow();
  });

  it("returns the user when logged in", () => {
    store.token = "t";
    store.user = { id: "u1", role: "student" };
    expect(requireLogin("/x")).toEqual({ user: { id: "u1", role: "student" } });
  });
});
