// Site-wide announcement bar above the navbar (admin CMS "announcement"; off
// by default). Visitors can close it; the dismissal is stored in localStorage
// against a hash of the text, so new text shows again.
//
// The server can't see localStorage, so it renders the bar whenever it is in
// its date window, and after mount the browser hides it if this visitor has
// already dismissed this text. Both first renders match (no hydration error).
import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { ArrowRight, Megaphone, X } from "lucide-react";
import {
  ANNOUNCEMENT_DISMISSED_KEY,
  hashText,
  isAnnouncementVisible,
} from "@/lib/cms/announcement";
import { useSiteContent } from "@/lib/cms/query";
import { announcementBar } from "@/lib/cms/sections/announcement";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";

type Content = SectionContent<typeof announcementBar>;

const TONES: Record<string, string> = {
  info: "bg-brand-gradient text-white",
  warning: "bg-amber-400 text-amber-950",
  success: "bg-emerald-600 text-white",
};

function readDismissed(): string | null {
  try {
    return window.localStorage.getItem(ANNOUNCEMENT_DISMISSED_KEY);
  } catch {
    return null;
  }
}

export function AnnouncementBar() {
  const content = useSiteContent(announcementBar);
  const [dismissed, setDismissed] = useState<string | null>(null);
  useEffect(() => setDismissed(readDismissed()), []);

  if (!isAnnouncementVisible(content, new Date(), dismissed)) return null;
  return (
    <AnnouncementBarView
      content={content}
      onClose={() => {
        const hash = hashText(content.text);
        try {
          window.localStorage.setItem(ANNOUNCEMENT_DISMISSED_KEY, hash);
        } catch {
          // Private mode etc.: it just closes for this page view.
        }
        setDismissed(hash);
      }}
    />
  );
}

export function AnnouncementBarView({
  content: c,
  onClose,
}: {
  content: Content;
  onClose?: () => void;
}) {
  const href = c.linkHref.trim();
  const label = c.linkLabel;
  const linkCls =
    "inline-flex items-center gap-1 whitespace-nowrap font-semibold underline-offset-4 hover:underline";
  const router = useRouter();
  // A page on this site ("/exams?q=ssc" too) opens through the router, like
  // RichText's links: <Link to> takes a route path, not a full address.
  const internal = href.startsWith("/") && !href.startsWith("//");
  const link = !href ? null : internal ? (
    <a
      href={href}
      className={linkCls}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        router.history.push(href);
      }}
    >
      {label} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </a>
  ) : (
    <a
      href={href}
      className={linkCls}
      {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {label} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </a>
  );

  return (
    <div
      role="region"
      aria-label="Announcement"
      className={cn("relative", TONES[c.tone] ?? TONES.info)}
    >
      <div className="container mx-auto flex min-h-10 items-center justify-center gap-x-3 gap-y-1 px-10 py-2 text-center text-sm lg:px-12">
        <Megaphone className="hidden h-4 w-4 shrink-0 opacity-80 sm:block" aria-hidden />
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5">
          <span>{c.text}</span>
          {link}
        </p>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close announcement"
          className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full opacity-80 transition hover:bg-black/10 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current lg:right-4"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
