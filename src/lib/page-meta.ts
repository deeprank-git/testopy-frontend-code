// Per-page <head> tags for the public detail pages (exams, current affairs,
// PDFs, typing tests, CMS pages): title, description, social preview tags and
// the canonical link.
//
// The data comes from each route's loader, on the server only (loadHeadData):
// that is the HTML search engines and link previews read. The page's own
// useQuery still fetches it in the browser as before. Fetching in the loader
// on the client too would either block navigation or fetch everything twice;
// there the generic fallback title applies, as it did before.
import { resolveCurrentAffairsImageUrl, resolveMediaUrl } from "@/services/mediaService";

// The public address. Fixed because head() also runs in the browser, where the
// server's SITE_URL is not available.
export const SITE_ORIGIN = "https://testopy.com";
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;

export type SeoInfo = {
  title: string;
  description?: string;
  image?: string | null;
  type?: "website" | "article";
};

type Meta =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };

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

/** head() result for one page. Without an image the root's default preview applies. */
export function pageHead({
  title,
  description,
  image,
  type = "website",
  path,
  noindex = false,
}: SeoInfo & { path: string; noindex?: boolean }) {
  const fullTitle = `${title} | Testopy`;
  const url = SITE_ORIGIN + encodeURI(path);
  const meta: Meta[] = [
    { title: fullTitle },
    { property: "og:title", content: fullTitle },
    { name: "twitter:title", content: fullTitle },
    { property: "og:url", content: url },
    { property: "og:type", content: type },
  ];
  if (description) {
    meta.push(
      { name: "description", content: description },
      { property: "og:description", content: description },
      { name: "twitter:description", content: description },
    );
  }
  if (image) {
    meta.push({ property: "og:image", content: image }, { name: "twitter:image", content: image });
  }
  if (noindex) meta.push({ name: "robots", content: "noindex" });
  return { meta, links: [{ rel: "canonical", href: url }] };
}

/**
 * Runs `load` on the server only; null in the browser (see the top of this
 * file). A 404, or an empty result, is reported as notFound; other errors are
 * swallowed so the page still renders with the fallback title.
 */
export async function loadHeadData<T>(
  load: () => Promise<T | null | undefined>,
  onServer = typeof window === "undefined",
): Promise<{ item: T | null; notFound: boolean } | null> {
  if (!onServer) return null;
  try {
    const item = (await load()) ?? null;
    return { item, notFound: item === null };
  } catch (err) {
    const status = (err as { response?: { status?: number } } | null)?.response?.status;
    return { item: null, notFound: status === 404 };
  }
}

// API documents, typed loosely: the builders read only a few string fields.
type Doc = object;
const field = (doc: Doc, key: string) => (doc as Record<string, unknown>)[key];
const text = (v: unknown) => (typeof v === "string" ? v : undefined);
const media = (v: unknown) => (text(v)?.trim() ? resolveMediaUrl(text(v)!) : undefined);

export function examSeo(series: Doc): SeoInfo {
  const name = text(field(series, "name")) ?? "Exam";
  return {
    title: `${name}: Mock Tests, Syllabus & Exam Dates`,
    description:
      plainExcerpt(field(series, "description")) ||
      `Free ${name} mock tests, previous year papers, syllabus, eligibility and important dates on Testopy.`,
    image: media(field(series, "image")),
  };
}

export function articleSeo(article: Doc): SeoInfo {
  return {
    title: text(field(article, "title")) ?? "Current Affairs",
    description: plainExcerpt(field(article, "summary")) || plainExcerpt(field(article, "content")),
    image: resolveCurrentAffairsImageUrl(text(field(article, "image"))),
    type: "article",
  };
}

export function pdfSeo(pdf: Doc): SeoInfo {
  const title = text(field(pdf, "title")) ?? "Study Material";
  return {
    title,
    description:
      plainExcerpt(field(pdf, "description")) ||
      `Download ${title} free: study material for government exams on Testopy.`,
    image: media(field(pdf, "thumbnail")),
  };
}

export function typingSeo(test: Doc): SeoInfo {
  const title = text(field(test, "title")) ?? "Typing Test";
  return {
    title,
    description:
      plainExcerpt(field(test, "description")) ||
      `Take the ${title} free online, with exam-style speed and accuracy scoring on Testopy.`,
    image: media(field(test, "thumbnail")),
  };
}

export function pageSeo(page: Doc): SeoInfo {
  return {
    title: text(field(page, "title")) ?? "Testopy",
    description: plainExcerpt(field(page, "content")),
  };
}
