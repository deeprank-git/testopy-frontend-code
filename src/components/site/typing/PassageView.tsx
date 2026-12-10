import { memo, useEffect, useRef } from "react";
import { currentWordParts, type WordState } from "@/lib/typing/engine";
import { cn } from "@/lib/utils";

const STATE_CLASS: Record<WordState, string> = {
  correct: "text-foreground",
  minor: "text-amber-600 dark:text-amber-400",
  wrong: "rounded-sm bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400",
  current: "",
  "current-error": "",
  pending: "text-muted-foreground/60",
};

function Caret({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "-mx-px inline-block h-[1.15em] w-0.5 translate-y-[0.2em] rounded-full bg-primary",
        active && "animate-pulse",
      )}
    />
  );
}

/**
 * The passage as the typing surface: finished words coloured by result, the
 * current word letter by letter with a caret, the rest greyed out. Keeps the
 * current line in view.
 */
export const PassageView = memo(function PassageView({
  words,
  wordStates,
  currentIndex,
  partial,
  focused,
  lang,
  mono,
}: {
  words: string[];
  wordStates: WordState[];
  currentIndex: number;
  /** What's typed of the current word so far. */
  partial: string;
  focused: boolean;
  lang: string;
  /** Monospace (Latin passages). */
  mono?: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const el = currentRef.current;
    if (!box || !el) return;
    // Scroll only the passage box (scrollIntoView would also move the page).
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 2.5 * el.offsetHeight) {
      box.scrollTo({ top: Math.max(0, top - el.offsetHeight), behavior: "smooth" });
    }
  }, [currentIndex]);

  return (
    <div
      ref={boxRef}
      lang={lang}
      className={cn(
        "relative max-h-[22rem] select-none overflow-y-auto text-xl leading-[2.2] md:text-2xl",
        mono && "font-mono tracking-tight",
      )}
      aria-label="Passage to type"
      onCopy={(e) => e.preventDefault()}
    >
      {words.map((w, i) => {
        if (i === currentIndex) {
          const p = currentWordParts(w, partial);
          return (
            <span key={i} ref={currentRef}>
              <span className="text-foreground">{p.done}</span>
              {p.error && (
                <span className="rounded-sm bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400">
                  {p.error}
                </span>
              )}
              {p.extra && (
                <span className="rounded-sm bg-red-100 text-red-600 opacity-80 dark:bg-red-950/60 dark:text-red-400">
                  {p.extra}
                </span>
              )}
              <Caret active={focused} />
              <span className="text-muted-foreground/60">{p.rest}</span>{" "}
            </span>
          );
        }
        return (
          <span key={i}>
            <span className={STATE_CLASS[wordStates[i] ?? "pending"]}>{w}</span>{" "}
          </span>
        );
      })}
      {currentIndex >= words.length && <Caret active={focused} />}
    </div>
  );
});
