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

// The backend's GET /api/content reads at most this many keys per request.
const MAX_KEYS_PER_REQUEST = 50;

type Waiter = { resolve: (data: Record<string, unknown>) => void; reject: (e: unknown) => void };
let pending: Map<string, Waiter[]> | null = null;

const status = (e: unknown) => (e as { response?: { status?: number } } | null)?.response?.status;

async function flush() {
  const batch = pending!;
  pending = null;
  const keys = [...batch.keys()];
  for (let i = 0; i < keys.length; i += MAX_KEYS_PER_REQUEST) {
    const chunk = keys.slice(i, i + MAX_KEYS_PER_REQUEST);
    try {
      const res = await getContent(chunk);
      for (const k of chunk) batch.get(k)!.forEach((w) => w.resolve(res.data?.[k] ?? {}));
    } catch (e) {
      // No content API (404, e.g. the backend isn't updated yet): nothing is
      // saved, so the site shows its built-in text without retrying.
      for (const k of chunk)
        batch.get(k)!.forEach((w) => (status(e) === 404 ? w.resolve({}) : w.reject(e)));
    }
  }
}

/**
 * One section's saved data. Keys asked for in the same tick (every
 * useSiteContent on a page, or the root and page loaders together) share one
 * request instead of one each.
 */
export function loadContentKey(key: string): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    if (!pending) {
      pending = new Map();
      setTimeout(flush, 0);
    }
    const waiters = pending.get(key) ?? [];
    waiters.push({ resolve, reject });
    pending.set(key, waiters);
  });
}

export const siteContentQuery = (key: string) =>
  queryOptions({
    queryKey: ["site-content", key],
    queryFn: () => loadContentKey(key),
    staleTime: CONTENT_STALE_MS,
    // Pages fall back to the built-in text, so don't keep hammering a down API.
    retry: 1,
  });

/** Loader helper: fetch every missing key (one request) and seed each cache entry. Never throws. */
export async function prefetchSiteContent(queryClient: QueryClient, defs: SectionDef[]) {
  const missing = defs
    .map((d) => d.key)
    .filter((k) => {
      const state = queryClient.getQueryState(["site-content", k]);
      return !state?.data || Date.now() - state.dataUpdatedAt > CONTENT_STALE_MS;
    });
  if (!missing.length) return;
  await loadHeadData(async () => {
    const data = await Promise.all(missing.map(loadContentKey));
    missing.forEach((k, i) => queryClient.setQueryData(["site-content", k], data[i]));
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
