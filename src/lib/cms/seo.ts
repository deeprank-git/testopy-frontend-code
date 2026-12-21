// Per-page SEO from the CMS (sections/seo.ts): a page's head() uses only what
// an admin saved, through seoMeta (lib/site-seo.ts), so an unedited page keeps
// its built-in search and share texts exactly.
import type { QueryClient } from "@tanstack/react-query";

export type SavedSeo = { title: string | null; description: string | null };

const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export function savedSeo(data: unknown): SavedSeo {
  const d = (data ?? {}) as Record<string, unknown>;
  return { title: clean(d.title), description: clean(d.description) };
}

/** After prefetchSiteContent: the section's saved SEO values. */
export const cachedSeo = (queryClient: QueryClient, key: string): SavedSeo =>
  savedSeo(queryClient.getQueryData(["site-content", key]));
