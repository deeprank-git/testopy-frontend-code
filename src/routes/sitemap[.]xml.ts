import { createFileRoute } from "@tanstack/react-router";
import { collectSitemapEntries, siteOrigin, sitemapXml, type SitemapEntry } from "@/lib/seo";

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, "") ?? "";

const fetchJson = async (path: string) => {
  const res = await fetch(`${API_BASE}${path}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};

// Building it reads the whole catalogue from the API (a few seconds), so the
// list is kept in memory for 15 minutes.
const CACHE_MS = 15 * 60 * 1000;
let cache: { at: number; entries: SitemapEntry[] } | null = null;
const entriesNow = async () => {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.entries;
  const entries = await collectSitemapEntries(fetchJson);
  cache = { at: Date.now(), entries };
  return entries;
};

// GET /sitemap.xml: public pages plus live exams, PDFs, typing tests and
// current affairs, read from the API (see lib/seo.ts).
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const entries = await entriesNow();
        return new Response(sitemapXml(siteOrigin(request, process.env.SITE_URL), entries), {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
