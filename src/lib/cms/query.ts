// Public reads of CMS sections. One cache entry per key (["site-content", key])
// so pages that share a section (navbar, footer) share the fetch. Route loaders
// call prefetchSiteContent so SSR HTML already has the edited text; if the API
// is down or slow, components fall back to the built-in defaults.
import { useMemo } from "react";
import { queryOptions, useQuery, type QueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { getContent } from "@/services/contentService";
import { loadHeadData } from "@/lib/page-meta";
import { resolveSection } from "./resolve";
import type { SectionContent, SectionDef } from "./types";

export const CONTENT_STALE_MS = 5 * 60 * 1000;

/** The admin CMS list (every saved section), shared by the list and editor routes. */
export const ADMIN_CONTENT_KEY = ["admin-content"];

export const siteContentQuery = (key: string) =>
  queryOptions({
    queryKey: ["site-content", key],
    queryFn: async (): Promise<Record<string, unknown>> =>
      (await getContent([key])).data?.[key] ?? {},
    staleTime: CONTENT_STALE_MS,
  });

/** Loader helper: fetch every missing key in one request and seed each cache entry. Never throws. */
export async function prefetchSiteContent(queryClient: QueryClient, defs: SectionDef[]) {
  const missing = defs
    .map((d) => d.key)
    .filter((k) => {
      const state = queryClient.getQueryState(["site-content", k]);
      return !state?.data || Date.now() - state.dataUpdatedAt > CONTENT_STALE_MS;
    });
  if (!missing.length) return;
  await loadHeadData(async () => {
    const res = await getContent(missing);
    for (const k of missing) queryClient.setQueryData(["site-content", k], res.data?.[k] ?? {});
    return true;
  });
}

export function useSiteContent<S extends SectionDef>(def: S): SectionContent<S> {
  const { data } = useQuery(siteContentQuery(def.key));
  return useMemo(() => resolveSection(def, data), [def, data]);
}

/**
 * For screens that may render outside the QueryClientProvider (the root
 * route's error and not-found screens): reads what the root loader prefetched
 * from the router's query client, without subscribing. Never throws; falls
 * back to the defaults.
 */
export function useCachedSiteContent<S extends SectionDef>(def: S): SectionContent<S> {
  const router = useRouter();
  let data: unknown;
  try {
    const qc = (router.options.context as { queryClient?: QueryClient } | undefined)?.queryClient;
    data = qc?.getQueryData(["site-content", def.key]);
  } catch {
    data = undefined;
  }
  return resolveSection(def, data);
}
