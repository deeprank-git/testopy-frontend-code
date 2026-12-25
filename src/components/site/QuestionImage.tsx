import { useState } from "react";
import { ImageOff, ZoomIn } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * The optional picture of a question (or its explanation), shown whole; clicking it opens a larger
 * view. Pass a `key` per question where one place shows several in turn, so
 * the previous picture never stays up while the next one loads.
 */
export function QuestionImage({
  src,
  of = "question",
  className,
}: {
  src?: string;
  of?: "question" | "explanation";
  className?: string;
}) {
  // The address that failed, so a new `src` gets its own try.
  const [failed, setFailed] = useState<string | null>(null);
  if (!src) return null;
  if (failed === src) {
    return (
      <LoadError
        what={`This ${of}'s image`}
        onRetry={() => setFailed(null)}
        className={className}
      />
    );
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Enlarge the ${of} image`}
          className={cn(
            "block w-fit max-w-full cursor-zoom-in rounded-lg border border-border bg-white p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <img
            src={src}
            alt={`Figure for this ${of}`}
            className="max-h-80 max-w-full object-contain"
            onError={() => setFailed(src)}
          />
        </button>
      </DialogTrigger>
      <LargeView src={src} title={of === "question" ? "Question image" : "Explanation image"} />
    </Dialog>
  );
}

/**
 * The optional picture of an answer option. Clicking the picture itself picks
 * the option (it sits inside the option's label), so enlarging has its own
 * button. Same `key` advice as QuestionImage.
 */
export function OptionImage({
  src,
  letter,
  className,
}: {
  src?: string;
  letter: string;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src) return null;
  if (failed === src) {
    return (
      <LoadError
        what={`Option ${letter}'s image`}
        onRetry={() => setFailed(null)}
        className={className}
      />
    );
  }
  return (
    <span className={cn("flex items-end gap-1.5", className)}>
      <img
        src={src}
        alt={`Option ${letter}`}
        className="max-h-36 min-w-0 max-w-[calc(100%-2.5rem)] rounded-md border border-border bg-white object-contain p-1.5"
        onError={() => setFailed(src)}
      />
      <Dialog>
        <DialogTrigger asChild>
          <button
            type="button"
            aria-label={`Enlarge option ${letter}'s image`}
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ZoomIn className="size-4" />
          </button>
        </DialogTrigger>
        <LargeView src={src} title={`Option ${letter}`} />
      </Dialog>
    </span>
  );
}

function LargeView({ src, title }: { src: string; title: string }) {
  return (
    <DialogContent className="max-w-[min(95vw,1100px)] p-4 pt-12" aria-describedby={undefined}>
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <div className="max-h-[80vh] overflow-auto rounded-md bg-white">
        <img src={src} alt={title} className="mx-auto max-w-full" />
      </div>
    </DialogContent>
  );
}

function LoadError({
  what,
  onRetry,
  className,
}: {
  what: string;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <span
      role="alert"
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground",
        className,
      )}
    >
      <ImageOff className="size-4" /> {what} couldn't be loaded.
      <button type="button" className="font-medium text-primary hover:underline" onClick={onRetry}>
        Try again
      </button>
    </span>
  );
}
