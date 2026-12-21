// Renders `children` inside an iframe, so the site's responsive styles
// (Tailwind's sm/md/lg/xl breakpoints, which follow the window width) see the
// iframe's width: a phone-width frame shows the phone layout.
//
// The children stay in this React tree (createPortal), so React Query, the
// router and the editor's state keep working. The page's stylesheets are
// copied into the frame and re-copied when they change (Vite hot updates).
// Clicks are switched off inside (links in a preview must not navigate the
// admin), but the frame still scrolls.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const SHELL = "<!DOCTYPE html><html><head></head><body></body></html>";
const STYLE_NODES = 'style, link[rel="stylesheet"]';

function copyStyles(doc: Document) {
  doc.head.querySelectorAll("[data-copied-style]").forEach((n) => n.remove());
  document.head.querySelectorAll(STYLE_NODES).forEach((node) => {
    const copy = node.cloneNode(true) as HTMLElement;
    copy.setAttribute("data-copied-style", "");
    doc.head.appendChild(copy);
  });
}

function copyRootAttributes(doc: Document) {
  doc.documentElement.className = document.documentElement.className;
  const style = document.documentElement.getAttribute("style");
  if (style) doc.documentElement.setAttribute("style", style);
  else doc.documentElement.removeAttribute("style");
  doc.body.className = document.body.className;
}

export function FramePortal({
  title,
  width,
  height,
  onContentHeight,
  className,
  style,
  children,
}: {
  title: string;
  width: number;
  /** The frame's own height; with `onContentHeight` the caller can size it to the content. */
  height: number;
  /** Called with the content's height whenever it changes. */
  onContentHeight?: (height: number) => void;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [mount, setMount] = useState<HTMLElement | null>(null);
  const onHeight = useRef(onContentHeight);
  onHeight.current = onContentHeight;

  const setUp = () => {
    const doc = ref.current?.contentDocument;
    // Before the srcdoc loads, the frame briefly holds an about:blank page
    // that the srcdoc then replaces: only set up the real one.
    if (!doc?.body || doc.URL !== "about:srcdoc" || doc.body.dataset.ready) return;
    doc.body.dataset.ready = "1";
    const base = doc.createElement("base");
    base.href = window.location.origin + "/";
    doc.head.appendChild(base);
    copyStyles(doc);
    copyRootAttributes(doc);
    doc.body.style.margin = "0";
    const root = doc.createElement("div");
    // No clicks inside the preview; the frame itself still scrolls.
    root.style.pointerEvents = "none";
    root.style.userSelect = "none";
    doc.body.appendChild(root);
    setMount(root);
  };

  // onLoad can fire before React attaches it (server-rendered admin page).
  useEffect(() => {
    if (ref.current?.contentDocument?.readyState === "complete") setUp();
  }, []);

  // Keep the frame's styles and theme in step with the admin page.
  useEffect(() => {
    if (!mount) return;
    const doc = mount.ownerDocument;
    const styles = new MutationObserver(() => copyStyles(doc));
    styles.observe(document.head, { childList: true, subtree: true, characterData: true });
    const root = new MutationObserver(() => copyRootAttributes(doc));
    root.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style"],
    });
    root.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    return () => {
      styles.disconnect();
      root.disconnect();
    };
  }, [mount]);

  // Report the content's height (the frame's own ResizeObserver sees its layout).
  useEffect(() => {
    if (!mount) return;
    const win = mount.ownerDocument.defaultView as (Window & typeof globalThis) | null;
    if (!win?.ResizeObserver) return;
    const report = () => onHeight.current?.(Math.ceil(mount.getBoundingClientRect().height));
    const ro = new win.ResizeObserver(report);
    ro.observe(mount);
    report();
    return () => ro.disconnect();
  }, [mount]);

  return (
    <>
      <iframe
        ref={ref}
        title={title}
        srcDoc={SHELL}
        onLoad={setUp}
        width={width}
        height={height}
        className={className}
        style={{ border: 0, display: "block", ...style }}
      />
      {mount && createPortal(children, mount)}
    </>
  );
}
