import { useState } from "react";
import { ImageOff } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * The optional picture of a question, shown whole; clicking it opens a larger
 * view. Pass a `key` per question where one place shows several in turn, so
 * the previous picture never stays up while the next one loads.
 */
export function QuestionImage({ src, className }: { src?: string; className?: string }) {
  // The address that failed, so a new `src` gets its own try.
  const [failed, setFailed] = useState<string | null>(null);
  if (!src) return null;
  if (failed === src) {
    return (
      <div
        role="alert"
        className={cn(
          "flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground",
          className,
        )}
      >
        <ImageOff className="size-4" /> This question's image couldn't be loaded.
        <button
          type="button"
          className="font-medium text-primary hover:underline"
          onClick={() => setFailed(null)}
        >
          Try again
        </button>
      </div>
    );
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Enlarge the question image"
          className={cn(
            "block w-fit max-w-full cursor-zoom-in rounded-lg border border-border bg-white p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <img
            src={src}
            alt="Figure for this question"
            className="max-h-80 max-w-full object-contain"
            onError={() => setFailed(src)}
          />
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-[min(95vw,1100px)] p-4 pt-12" aria-describedby={undefined}>
        <DialogTitle className="sr-only">Question image</DialogTitle>
        <div className="max-h-[80vh] overflow-auto rounded-md bg-white">
          <img src={src} alt="Figure for this question" className="mx-auto max-w-full" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
