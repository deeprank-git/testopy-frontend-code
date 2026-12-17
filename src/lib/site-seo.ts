// Site-wide meta title, description and share image, edited on the admin SEO
// page (admin-dashboard.seo.tsx) and stored in the backend's settings. The
// root route and the home page read them in their loaders; an empty value
// means the page's built-in text (or public/og-image.png) applies.
import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { getSettings } from "@/services/settingService";
import { unwrapItem } from "@/lib/api-unwrap";
import { SHAREABLE_IMAGE, SITE_ORIGIN, loadHeadData } from "@/lib/page-meta";
import { resolveMediaUrl } from "@/services/mediaService";

// Same key as the Footer, MaintenanceGate and others, so they share one fetch.
export const siteSettingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: getSettings,
  staleTime: 5 * 60 * 1000,
});

export type SiteSeo = {
  title: string | null;
  description: string | null;
  /** Absolute URL for og:image. */
  image: string | null;
};

const clean = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/**
 * The share image's absolute URL (sharing apps need one), or null when it is
 * not set or not a format they all show. Uploaded files (/uploads/…) are
 * served by the API's host.
 */
export function shareImageUrl(stored: unknown): string | null {
  const value = clean(stored);
  if (!value || !SHAREABLE_IMAGE.test(value)) return null;
  if (value.includes("/uploads/")) {
    const url = resolveMediaUrl(value);
    return /^https?:\/\//.test(url) ? url : SITE_ORIGIN + (url.startsWith("/") ? "" : "/") + url;
  }
  return /^https?:\/\//.test(value) ? value : null;
}

/** The saved SEO values from a GET /settings response; null where not set. */
export function siteSeo(payload: unknown): SiteSeo {
  type Settings = { seo?: { metaTitle?: unknown; metaDescription?: unknown; ogImage?: unknown } };
  const seo = unwrapItem<Settings>(payload)?.seo;
  return {
    title: clean(seo?.metaTitle),
    description: clean(seo?.metaDescription),
    image: shareImageUrl(seo?.ogImage),
  };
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
  saved: Pick<SiteSeo, "title" | "description"> | undefined,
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
