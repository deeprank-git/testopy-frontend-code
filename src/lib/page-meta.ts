// <head> tags for the public pages: title, description, social preview tags,
// the canonical link and structured data (JSON-LD).
//
// Detail pages (exams, current affairs, PDFs, typing tests, CMS pages, exam
// alerts) load their main query in the route loader, into the same query cache
// the page's useQuery reads. On the server that cache is sent with the HTML
// (router.tsx), so search engines get the full page and the browser doesn't
// fetch it again; on in-app navigation the loader fills the cache before the
// page shows. head() is built from what the loader returns.
import type { QueryClient } from "@tanstack/react-query";
import { resolveCurrentAffairsImageUrl, resolveMediaUrl } from "@/services/mediaService";
import { ALERT_TYPE_META, formatAlertDate, type ExamAlert } from "@/lib/exam-alerts";

// The public address. Fixed because head() also runs in the browser, where the
// server's SITE_URL is not available.
export const SITE_ORIGIN = "https://testopy.com";
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;

// Queries loaded by a route loader stay fresh this long, so the page's own
// useQuery doesn't fetch the same data again right after.
export const DETAIL_STALE_MS = 60 * 1000;

// A loader waits this long for the API; after that the page renders with the
// fallback title and its useQuery keeps loading in the browser.
export const HEAD_DATA_TIMEOUT_MS = 3000;

type JsonLd = Record<string, unknown>;

export type SeoInfo = {
  title: string;
  description?: string;
  image?: string | null;
  type?: "website" | "article";
  jsonLd?: JsonLd[];
};

type Meta =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };

const absolute = (path: string) => SITE_ORIGIN + encodeURI(path);

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&lt;": "<",
  "&gt;": ">",
};

/** Plain text from text or HTML, cut to `max` characters at a word boundary. */
export function plainExcerpt(value: unknown, max = 160): string {
  if (typeof value !== "string") return "";
  const text = value
    .replace(/<[^>]*>/g, " ")
    .replace(/&(nbsp|amp|quot|#39|apos|lt|gt);/g, (e) => ENTITIES[e] ?? e)
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:-]+$/, "")}…`;
}

/** og:url and the canonical link, for a page that sets its own title (list pages). */
export function canonicalHead(path: string) {
  const url = absolute(path);
  return {
    meta: [{ property: "og:url", content: url }],
    links: [{ rel: "canonical", href: url }],
  };
}

/** Adds og:url and the canonical link to a list page's own head(). */
export function withCanonical<M, H extends { meta: M[] }>(path: string, head: H) {
  const c = canonicalHead(path);
  return { ...head, meta: [...head.meta, ...c.meta], links: c.links };
}

// JSON-LD script tags. "<" is escaped so no value can close the script.
export const jsonLdScripts = (items: JsonLd[]) =>
  items.map((item) => ({
    type: "application/ld+json",
    children: JSON.stringify({ "@context": "https://schema.org", ...item }).replace(
      /</g,
      "\\u003c",
    ),
  }));

// Formats every sharing app displays (WebP and SVG are not shown by some).
export const SHAREABLE_IMAGE = /\.(png|jpe?g|gif)(\?|#|$)/i;

/**
 * head() result for one page. Without an image, or with one in another format,
 * the root's default preview applies.
 */
export function pageHead({
  title,
  description,
  image,
  type = "website",
  jsonLd = [],
  path,
  noindex = false,
}: SeoInfo & { path: string; noindex?: boolean }) {
  const fullTitle = `${title} | Testopy`;
  const { meta: urlMeta, links } = canonicalHead(path);
  const meta: Meta[] = [
    { title: fullTitle },
    { property: "og:title", content: fullTitle },
    { name: "twitter:title", content: fullTitle },
    ...urlMeta,
    { property: "og:type", content: type },
  ];
  if (description) {
    meta.push(
      { name: "description", content: description },
      { property: "og:description", content: description },
      { name: "twitter:description", content: description },
    );
  }
  if (image && SHAREABLE_IMAGE.test(image)) {
    meta.push({ property: "og:image", content: image }, { name: "twitter:image", content: image });
  }
  if (noindex) meta.push({ name: "robots", content: "noindex" });
  return { meta, links, scripts: jsonLdScripts(noindex ? [] : jsonLd) };
}

/**
 * Runs a detail page's loader work and never throws. A 404, or an empty
 * result, is reported as notFound; other errors, and taking longer than
 * `timeoutMs`, leave the page to render with its fallback title.
 */
export async function loadHeadData<T>(
  load: () => Promise<T | null | undefined>,
  timeoutMs = HEAD_DATA_TIMEOUT_MS,
): Promise<{ item: T | null; notFound: boolean }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), timeoutMs);
  });
  try {
    const result = await Promise.race([load(), timeout]);
    if (result === "timeout") return { item: null, notFound: false };
    const item = result ?? null;
    return { item, notFound: item === null };
  } catch (err) {
    const status = (err as { response?: { status?: number } } | null)?.response?.status;
    return { item: null, notFound: status === 404 };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * List pages: loads the page's queries (the same options its useQuery calls
 * use) into the cache, so the server sends the lists with the HTML. Never
 * throws; a query that fails or is slower than `timeoutMs` is left to the
 * page, which loads it in the browser.
 */
export async function prefetchPageData(
  queryClient: QueryClient,
  // queryOptions(...) results of any data type.
  queries: readonly { queryKey: readonly unknown[]; queryFn?: unknown }[],
  timeoutMs = HEAD_DATA_TIMEOUT_MS,
): Promise<void> {
  type Options = Parameters<QueryClient["ensureQueryData"]>[0];
  await loadHeadData(async () => {
    await Promise.allSettled(
      queries.map((q) =>
        queryClient.ensureQueryData({ ...(q as Options), revalidateIfStale: true }),
      ),
    );
    return true;
  }, timeoutMs);
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absolute(it.path),
    })),
  };
}

export const ORGANIZATION_JSON_LD: JsonLd = {
  "@type": "Organization",
  name: "Testopy",
  url: SITE_ORIGIN,
  logo: `${SITE_ORIGIN}/docs/testopy-logo.png`,
};

// The site's name for search results (home page).
export const WEBSITE_JSON_LD: JsonLd = {
  "@type": "WebSite",
  name: "Testopy",
  url: `${SITE_ORIGIN}/`,
};

// API documents, typed loosely: the builders read only a few string fields.
type Doc = object;
const field = (doc: Doc, key: string) => (doc as Record<string, unknown>)[key];
const text = (v: unknown) => (typeof v === "string" ? v : undefined);
const media = (v: unknown) => (text(v)?.trim() ? resolveMediaUrl(text(v)!) : undefined);

const HOME = { name: "Home", path: "/" };

// Breadcrumbs for a detail page under a section, when its path is known.
const crumbs = (section: { name: string; path: string }, name: string, path?: string) =>
  path ? [breadcrumbJsonLd([HOME, section, { name, path }])] : [];

export function newsArticleJsonLd(article: Doc, path: string): JsonLd {
  const image = resolveCurrentAffairsImageUrl(text(field(article, "image")));
  const published = text(field(article, "date")) ?? text(field(article, "createdAt"));
  return {
    "@type": "NewsArticle",
    headline: text(field(article, "title")) ?? "",
    description: plainExcerpt(field(article, "summary")) || plainExcerpt(field(article, "content")),
    ...(image ? { image: [image] } : {}),
    ...(published ? { datePublished: published } : {}),
    ...(text(field(article, "updatedAt"))
      ? { dateModified: text(field(article, "updatedAt")) }
      : {}),
    mainEntityOfPage: absolute(path),
    publisher: ORGANIZATION_JSON_LD,
  };
}

export function examSeo(series: Doc, path?: string): SeoInfo {
  const name = text(field(series, "name")) ?? "Exam";
  return {
    title: `${name}: Mock Tests, Syllabus & Exam Dates`,
    description:
      plainExcerpt(field(series, "description")) ||
      `Free ${name} mock tests, previous year papers, syllabus, eligibility and important dates on Testopy.`,
    image: media(field(series, "image")),
    jsonLd: crumbs({ name: "Exams", path: "/exams" }, name, path),
  };
}

export function articleSeo(article: Doc, path?: string): SeoInfo {
  const title = text(field(article, "title")) ?? "Current Affairs";
  return {
    title,
    description: plainExcerpt(field(article, "summary")) || plainExcerpt(field(article, "content")),
    image: resolveCurrentAffairsImageUrl(text(field(article, "image"))),
    type: "article",
    jsonLd: path
      ? [
          newsArticleJsonLd(article, path),
          ...crumbs({ name: "Current Affairs", path: "/current-affairs" }, title, path),
        ]
      : [],
  };
}

export function pdfSeo(pdf: Doc, path?: string): SeoInfo {
  const title = text(field(pdf, "title")) ?? "Study Material";
  return {
    title,
    description:
      plainExcerpt(field(pdf, "description")) ||
      `Download ${title} free: study material for government exams on Testopy.`,
    image: media(field(pdf, "thumbnail")),
    jsonLd: crumbs({ name: "Study Material", path: "/study-material" }, title, path),
  };
}

export function typingSeo(test: Doc, path?: string): SeoInfo {
  const title = text(field(test, "title")) ?? "Typing Test";
  return {
    title,
    description:
      plainExcerpt(field(test, "description")) ||
      `Take the ${title} free online, with exam-style speed and accuracy scoring on Testopy.`,
    image: media(field(test, "thumbnail")),
    jsonLd: crumbs({ name: "Typing Test", path: "/typing-test" }, title, path),
  };
}

export function alertSeo(alert: ExamAlert, path?: string): SeoInfo {
  const label = (ALERT_TYPE_META[alert.type] ?? ALERT_TYPE_META.other).label;
  const date = formatAlertDate(alert.date);
  return {
    title: `${alert.title}: ${label}, ${date}`,
    description:
      plainExcerpt(alert.description) ||
      `${alert.title}: ${label.toLowerCase()} on ${date}. Official links, important dates and free mock tests on Testopy.`,
    jsonLd: crumbs({ name: "Exam Alerts", path: "/exam-info" }, alert.title, path),
  };
}

export function pageSeo(page: Doc): SeoInfo {
  return {
    title: text(field(page, "title")) ?? "Testopy",
    description: plainExcerpt(field(page, "content")),
  };
}
