// Admin-written rich text (CMS *Html fields, Pages). The backend sanitizes it
// on save (utils/contentData.js); in the browser it is sanitized again with
// DOMPurify before it is rendered. During SSR there is no DOM for DOMPurify,
// so the server-sanitized HTML is used as it is.
//
// Links to pages on this site ("/exams") go through the router, like <Link>,
// instead of reloading the whole page.
import DOMPurify from "dompurify";
import { useRouter } from "@tanstack/react-router";
import type { MouseEvent } from "react";

const safe = (html: string) =>
  typeof window === "undefined" ? html : DOMPurify.sanitize(html, { ADD_ATTR: ["target"] });

export function RichText({
  html,
  as: Tag = "div",
  className,
}: {
  html: string;
  as?: "div" | "blockquote";
  className?: string;
}) {
  const router = useRouter();
  const onClick = (e: MouseEvent<HTMLElement>) => {
    const a = (e.target as HTMLElement).closest("a");
    const href = a?.getAttribute("href");
    if (!a || !href || !href.startsWith("/") || href.startsWith("//")) return;
    if (a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
      return;
    e.preventDefault();
    router.history.push(href);
  };
  return (
    <Tag className={className} onClick={onClick} dangerouslySetInnerHTML={{ __html: safe(html) }} />
  );
}
