import { useEffect, useRef, useState } from "react";
import { resolveMediaUrl } from "@/services/mediaService";
import { cn } from "@/lib/utils";

// An exam's emblem as uploaded by admins (TestSeries.image), shown on a white
// tile so the circular authority seals (SSC, UPSC, IBPS, Railways, WBPSC…)
// read clearly at small sizes.
//
// Falls back to a neutral monogram when there is no image, when it fails to
// load, or when the upload is clearly not a logo — a wide banner (e.g. a
// "Recruitment 2022" promo graphic) is unreadable at this size and would look
// broken. The fallback never imitates an official emblem.

const MAX_LOGO_RATIO = 1.45;

function monogram(name: string) {
  const words = name
    .replace(/[^A-Za-z0-9 ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  // Acronym-style names ("SSC CGL", "IBPS PO") read best as their first word.
  if (/^[A-Z]{2,5}$/.test(words[0])) return words[0].slice(0, 4);
  return words
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function ExamLogo({
  name,
  image,
  className,
  rounded = "rounded-xl",
  fallbackClassName,
}: {
  name: string;
  image?: string | null;
  /** Size classes, e.g. "h-12 w-12". */
  className?: string;
  rounded?: string;
  /** Extra classes for the monogram fallback only (e.g. a brand tint). */
  fallbackClassName?: string;
}) {
  const src = image ? resolveMediaUrl(image) : undefined;
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  const check = (img: HTMLImageElement) => {
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h || w / h > MAX_LOGO_RATIO || h / w > MAX_LOGO_RATIO) setFailed(true);
  };
  // A server-rendered image can finish loading before hydration, in which case
  // React never sees its load/error event — check it once on mount instead.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete) check(img);
  }, [src]);

  if (!src || failed) {
    const text = monogram(name);
    return (
      <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center border border-border bg-muted font-display font-bold tracking-tight text-muted-foreground",
          text.length > 2 ? "text-[10px]" : "text-xs",
          rounded,
          className,
          fallbackClassName,
        )}
      >
        {text}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden border border-border bg-white p-1",
        rounded,
        className,
      )}
    >
      <img
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        className="h-full w-full object-contain"
        onError={() => setFailed(true)}
        ref={imgRef}
        onLoad={(e) => check(e.currentTarget)}
      />
    </span>
  );
}
