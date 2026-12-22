// Links typed into the rich text editor (components/admin/RichTextEditor.tsx).
/** A link the site can use: http(s), mailto, tel or a path on this site. */
export function cleanLinkHref(raw: string): string | null {
  const href = raw.trim();
  if (!href) return null;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(href)) return href;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(href)) return `https://${href}`;
  return null;
}
