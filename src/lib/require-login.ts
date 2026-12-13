import { redirect } from "@tanstack/react-router";
import { getToken, getUser } from "@/lib/auth-store";

/**
 * Route `beforeLoad` guard: sends a guest to the login page, which brings them
 * back to `href` once they sign in. Reads the browser-only auth store, so the
 * route using it must set `ssr: false`.
 */
export function requireLogin(href: string) {
  const token = getToken();
  const user = getUser();
  if (!token || !user) {
    throw redirect({
      to: "/auth",
      search: { mode: "login", redirect: href } as never,
    });
  }
  return { user };
}
