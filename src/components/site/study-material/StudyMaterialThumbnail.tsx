import { useState } from "react";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveMediaUrl } from "@/services/mediaService";

/**
 * PDF cover image, or (when missing / failing to load) a tinted placeholder
 * with a PDF icon and the category name, so cards never show a broken image.
 * The caller sets the size/aspect via `className`.
 */
export function StudyMaterialThumbnail({
  thumbnail,
  title,
  categoryName,
  className,
  compact = false,
}: {
  thumbnail?: string;
  title: string;
  categoryName?: string;
  className?: string;
  /** Icon-only placeholder, for small table thumbnails. */
  compact?: boolean;
}) {
  const [errored, setErrored] = useState(false);
  const showImage = !!thumbnail && !errored;

  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {showImage ? (
        <img
          src={resolveMediaUrl(thumbnail)}
          alt={title}
          loading="lazy"
          onError={() => setErrored(true)}
          className="h-full w-full object-cover"
        />
      ) : compact ? (
        <div className="grid h-full w-full place-items-center bg-primary/10">
          <FileText className="h-4 w-4 text-primary" />
        </div>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/15 via-primary/5 to-emerald-500/10 p-3 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-background/80 shadow-sm">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          {categoryName && (
            <span className="line-clamp-1 text-xs font-semibold uppercase tracking-wide text-primary/80">
              {categoryName}
            </span>
          )}
          <span className="text-[10px] font-bold tracking-widest text-muted-foreground">PDF</span>
        </div>
      )}
    </div>
  );
}
