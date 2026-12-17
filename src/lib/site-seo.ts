// Site-wide meta title and description, edited on the admin SEO page
// (admin-dashboard.seo.tsx) and stored in the backend's settings. The root
// route and the home page read them in their loaders; an empty value means
// the page's built-in text applies.
import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { getSettings } from "@/services/settingService";
import { unwrapItem } from "@/lib/api-unwrap";
import { loadHeadData } from "@/lib/page-meta";

// Same key as the Footer, MaintenanceGate and others, so they share one fetch.
export const siteSettingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: getSettings,
  staleTime: 5 * 60 * 1000,
});

export type SiteSeo = { title: string | null; description: string | null };

const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** The saved SEO values from a GET /settings response; null where not set. */
export function siteSeo(payload: unknown): SiteSeo {
  type Settings = { seo?: { metaTitle?: unknown; metaDescription?: unknown } };
  const seo = unwrapItem<Settings>(payload)?.seo;
  return { title: clean(seo?.metaTitle), description: clean(seo?.metaDescription) };
}

/** For route loaders: fills the settings cache and returns the SEO values. Never throws. */
export async function loadSiteSeo(queryClient: QueryClient): Promise<SiteSeo> {
  const { item } = await loadHeadData(() => queryClient.ensureQueryData(siteSettingsQuery));
  return siteSeo(item);
}

/**
 * Title and description meta tags for a head(), with og: and twitter: copies.
 * Saved values win; otherwise the page's own texts (`og` for the share
 * preview, when it differs from the search text).
 */
export function seoMeta(
  saved: SiteSeo | undefined,
  fallback: { title: string; description: string; og?: { title?: string; description?: string } },
) {
  const title = saved?.title ?? fallback.title;
  const description = saved?.description ?? fallback.description;
  const ogTitle = saved?.title ?? fallback.og?.title ?? fallback.title;
  const ogDescription = saved?.description ?? fallback.og?.description ?? fallback.description;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: ogTitle },
    { property: "og:description", content: ogDescription },
    { name: "twitter:title", content: ogTitle },
    { name: "twitter:description", content: ogDescription },
  ];
}
