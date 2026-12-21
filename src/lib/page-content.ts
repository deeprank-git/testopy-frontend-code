// What a CMS Page (/pages/<slug>) holds: editor HTML, older plain text (from
// the old textarea; shown with its line breaks), or nothing.
import { BUILT_IN_LEGAL } from "./legal-pages";
export type PageBody = { kind: "html" | "text"; value: string } | { kind: "empty" };

const HAS_TAG = /<([a-z][a-z0-9]*)\b[^>]*>/i;

export function pageBody(content: unknown): PageBody {
  if (content == null) return { kind: "empty" };
  if (typeof content !== "string") return { kind: "text", value: JSON.stringify(content) };
  const visible = content
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  if (!visible) return { kind: "empty" };
  return { kind: HAS_TAG.test(content) ? "html" : "text", value: content };
}

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

/** Older plain-text page content as editor HTML (paragraphs and line breaks). */
export function textToHtml(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/[&<>"]/g, (c) => ESC[c]).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export type PageDoc = { content?: unknown; format?: string } | null | undefined;

/** A record saved before page HTML was sanitized on save (the backend marks newer ones "html"). */
export const isOlderRecord = (page: PageDoc) => !!page && page.format !== "html";

/**
 * What /pages/<slug> shows from a CMS page. Built-in pages (privacy, terms)
 * ignore older records, whose text predates the editor (some are damaged),
 * so the built-in text shows instead. Other pages show older records as plain
 * text, as before: their content was never sanitized, so it must not be
 * rendered as HTML (the server sends RichText's HTML as it is).
 */
export function shownBody(slug: string, page: PageDoc): PageBody {
  if (!page) return { kind: "empty" };
  const builtIn = BUILT_IN_LEGAL.some((b) => b.slug === slug);
  if (builtIn && isOlderRecord(page)) return { kind: "empty" };
  const body = pageBody(page.content);
  if (isOlderRecord(page)) return body.kind === "html" ? { kind: "text", value: body.value } : body;
  // Saved content is sanitized HTML, even when it has no tags ("Fish &amp; chips").
  return page.format === "html" && body.kind === "text"
    ? { kind: "html", value: body.value }
    : body;
}
