// What a CMS Page (/pages/<slug>) holds: editor HTML, older plain text (from
// the old textarea; shown with its line breaks), or nothing.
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
