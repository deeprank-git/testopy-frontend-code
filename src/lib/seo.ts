// robots.txt and sitemap.xml, served by src/routes/robots[.]txt.ts and
// src/routes/sitemap[.]xml.ts. The sitemap is built from the live API on each
// request, so new exams, PDFs, typing tests and articles show up by themselves.

import { alertSlug, isOldAlert } from "./exam-alerts";

export type SitemapEntry = { path: string; lastmod?: string };
type FetchJson = (path: string) => Promise<unknown>;

// Logged-in, admin and per-attempt pages: nothing for a search engine there.
const PRIVATE_PREFIXES = [
  "/admin-dashboard",
  "/admin",
  "/dashboard",
  "/test/",
  "/result/",
  "/typing-test/result/",
  "/auth",
];

// Public pages that always exist.
const FIXED_PATHS = [
  "/",
  "/exams",
  "/exam-info",
  "/current-affairs",
  "/study-material",
  "/typing-test",
  "/about-us",
  "/contact-us",
  "/pages/privacy-policy",
  "/pages/terms-and-conditions",
];

/**
 * The site's public address. SITE_URL (server env, e.g. https://testopy.com)
 * wins; otherwise the proxy's forwarded host and protocol, then the request.
 */
export function siteOrigin(request: Request, siteUrl?: string): string {
  if (siteUrl?.trim()) return siteUrl.trim().replace(/\/+$/, "");
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ?? url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

export function robotsTxt(origin: string): string {
  return [
    "User-agent: *",
    "Allow: /",
    ...PRIVATE_PREFIXES.map((p) => `Disallow: ${p}`),
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

const escapeXml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const day = (value?: string) => {
  if (!value) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
};

export function sitemapXml(origin: string, entries: SitemapEntry[]): string {
  const urls = entries
    .map(({ path, lastmod }) => {
      const date = day(lastmod);
      return `  <url><loc>${escapeXml(origin + path)}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

type Item = Record<string, unknown>;
const list = (body: unknown): Item[] => {
  const data = (body as { data?: unknown } | null)?.data;
  return Array.isArray(data) ? (data as Item[]) : [];
};
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
const idOf = (v: unknown) => (typeof v === "object" && v ? str((v as Item)._id) : str(v));

// Every page of a paged list (?page=&limit=, answering { data, pages }).
async function allPages(fetchJson: FetchJson, path: string, maxPages = 50): Promise<Item[]> {
  const items: Item[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const body = await fetchJson(`${path}${path.includes("?") ? "&" : "?"}page=${page}&limit=100`);
    items.push(...list(body));
    const pages = Number((body as { pages?: unknown } | null)?.pages) || 1;
    if (page >= pages) break;
  }
  return items;
}

// A section that fails (API down, endpoint changed) is left out rather than
// failing the whole sitemap.
const safely = async (load: () => Promise<SitemapEntry[]>) => {
  try {
    return await load();
  } catch {
    return [];
  }
};

/** Public pages plus live content. `fetchJson` takes an API path like "/pdfs?page=1". */
export async function collectSitemapEntries(fetchJson: FetchJson): Promise<SitemapEntry[]> {
  const sections = await Promise.all([
    // Exams: the public list is already published and active; also require an
    // active category, as the exams page does.
    safely(async () => {
      const [cats, series] = await Promise.all([
        fetchJson("/categories"),
        fetchJson("/test-series"),
      ]);
      const active = new Set(list(cats).map((c) => idOf(c._id)));
      return list(series)
        .filter((s) => active.has(idOf(s.category)))
        .map((s) => ({ path: `/exams/${idOf(s._id)}`, lastmod: str(s.updatedAt) }));
    }),
    safely(async () =>
      (await allPages(fetchJson, "/pdfs"))
        .filter((p) => str(p.slug))
        .map((p) => ({ path: `/study-material/${p.slug}`, lastmod: str(p.updatedAt) })),
    ),
    safely(async () =>
      (await allPages(fetchJson, "/typing-tests"))
        .filter((t) => str(t.slug))
        .map((t) => ({ path: `/typing-test/${t.slug}`, lastmod: str(t.updatedAt) })),
    ),
    // Exam alerts (every active one; without ?page the API returns them all),
    // except old ones, which their pages also mark noindex.
    safely(async () =>
      list(await fetchJson("/exam-alerts"))
        .filter(
          (a) => idOf(a._id) && str(a.title) && str(a.date) && !isOldAlert({ date: str(a.date)! }),
        )
        .map((a) => ({
          path: `/exam-info/${alertSlug({ _id: idOf(a._id)!, title: str(a.title)! })}`,
          lastmod: str(a.updatedAt),
        })),
    ),
    safely(async () =>
      list(await fetchJson("/current-affairs?limit=5000&fields=summary"))
        .filter((a) => idOf(a._id))
        .map((a) => ({
          path: `/current-affairs/${idOf(a._id)}`,
          lastmod: str(a.updatedAt) ?? str(a.date),
        })),
    ),
  ]);

  const seen = new Set<string>();
  return [...FIXED_PATHS.map((path) => ({ path })), ...sections.flat()].filter((e) => {
    if (seen.has(e.path)) return false;
    seen.add(e.path);
    return true;
  });
}
