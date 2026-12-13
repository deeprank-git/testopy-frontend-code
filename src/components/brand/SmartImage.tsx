import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * <img> that never shows the browser's broken-image box. If `src` is missing
 * or fails to load, `fallback` renders in the same box instead. The wrapper
 * owns the size/ratio (pass it via className) so layouts don't jump.
 */
export function SmartImage({
  src,
  alt,
  className,
  imgClassName,
  fit = "cover",
  fallback,
  eager,
  srcSet,
  sizes,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  fit?: "cover" | "contain";
  fallback: ReactNode;
  eager?: boolean;
  srcSet?: string;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const show = !!src && !failed;
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {show ? (
        <img
          src={src!}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={cn(
            "h-full w-full",
            fit === "cover" ? "object-cover" : "object-contain",
            imgClassName,
          )}
        />
      ) : (
        fallback
      )}
    </div>
  );
}
