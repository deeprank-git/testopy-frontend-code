import { memo, useEffect, useRef } from "react";
import type { WordState } from "@/lib/typing/engine";
import { cn } from "@/lib/utils";

const STATE_CLASS: Record<WordState, string> = {
  correct: "text-emerald-700 dark:text-emerald-400",
  minor:
    "text-amber-700 underline decoration-amber-400 decoration-dotted underline-offset-4 dark:text-amber-400",
  wrong:
    "text-red-600 underline decoration-red-400 decoration-2 underline-offset-4 dark:text-red-400",
  current: "rounded bg-primary/15 text-foreground ring-1 ring-primary/40",
  "current-error":
    "rounded bg-red-100 text-red-700 ring-1 ring-red-300 dark:bg-red-950/50 dark:text-red-300",
  pending: "text-muted-foreground",
};

/** The passage with each word coloured by progress; keeps the current word in view. */
export const PassageView = memo(function PassageView({
  words,
  wordStates,
  currentIndex,
  lang,
}: {
  words: string[];
  wordStates: WordState[];
  currentIndex: number;
  lang: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const el = currentRef.current;
    if (!box || !el) return;
    // Scroll only the passage box (scrollIntoView would also move the page).
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 2 * el.offsetHeight) {
      box.scrollTo({ top: Math.max(0, top - el.offsetHeight), behavior: "smooth" });
    }
  }, [currentIndex]);

  return (
    <div
      ref={boxRef}
      lang={lang}
      className="relative max-h-64 select-none overflow-y-auto rounded-xl border bg-card p-4 text-lg leading-loose md:p-5 md:text-xl"
      aria-label="Passage to type"
      onCopy={(e) => e.preventDefault()}
    >
      {words.map((w, i) => (
        <span key={i}>
          <span
            ref={i === currentIndex ? currentRef : undefined}
            className={cn("px-0.5", STATE_CLASS[wordStates[i] ?? "pending"])}
          >
            {w}
          </span>{" "}
        </span>
      ))}
    </div>
  );
});
