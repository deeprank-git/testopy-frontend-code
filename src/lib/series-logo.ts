import { resolveMediaUrl } from "@/services/mediaService";

// The logo to show for a test series: the API's `logo` (the series' own
// image, else its category's — see utils/seriesLogo.js in the backend),
// falling back to `image` for a response that predates `logo`.
// `image` alone is the series' own upload: only the admin edit form uses it.
export function seriesLogo(
  series: { logo?: string | null; image?: string | null } | null | undefined,
): string | undefined {
  return series?.logo || series?.image || undefined;
}

/** seriesLogo as a full URL, ready for an <img src>. */
export function seriesLogoUrl(series: Parameters<typeof seriesLogo>[0]): string | undefined {
  const logo = seriesLogo(series);
  return logo ? resolveMediaUrl(logo) : undefined;
}
