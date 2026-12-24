import { memo, useEffect, useMemo, useRef } from "react";
import type { CharState } from "@/lib/typing/engine";
import { cn } from "@/lib/utils";

const CHAR_CLASS: Record<CharState, string> = {
  correct: "text-foreground",
  wrong: "bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400",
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

/** A run of letters (a word, or the space after it) — re-renders only when its letters change. */
const Run = memo(function Run({
  chars,
  sig,
  caretAt,
  focused,
  isSpace,
}: {
  chars: string[];
  /** One letter per state ("c"/"w"/"p"), so memo can compare cheaply. */
  sig: string;
  /** Caret position inside this run, or -1. */
  caretAt: number;
  focused: boolean;
  isSpace?: boolean;
}) {
  const state = (i: number): CharState =>
    sig[i] === "c" ? "correct" : sig[i] === "w" ? "wrong" : "pending";
  return (
    <span
      // Words stay whole, except ones too long for a phone screen.
      className={isSpace ? undefined : chars.length > 20 ? "wrap-anywhere" : "whitespace-nowrap"}
      data-caret={caretAt >= 0 || undefined}
    >
      {chars.map((ch, i) => (
        <span key={i}>
          {caretAt === i && <Caret active={focused} />}
          <span className={CHAR_CLASS[state(i)]}>{ch}</span>
        </span>
      ))}
    </span>
  );
});

/**
 * The passage as the typing surface, character by character: typed letters
 * turn black (right) or red (wrong), Space included, with a caret at the next
 * letter. Keeps the caret line in view.
 */
export const PassageView = memo(function PassageView({
  chars,
  states,
  caret,
  extra,
  focused,
  lang,
  mono,
}: {
  chars: string[];
  states: CharState[];
  caret: number;
  /** Typed past the end of the passage. */
  extra: string;
  focused: boolean;
  lang: string;
  /** Monospace (Latin passages). */
  mono?: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);

  // Split into runs: each word, and each space, separately (lines wrap at spaces).
  const runs = useMemo(() => {
    const out: { start: number; chars: string[]; space: boolean }[] = [];
    chars.forEach((ch, i) => {
      const space = ch === " ";
      const last = out[out.length - 1];
      if (last && last.space === space && !space) last.chars.push(ch);
      else out.push({ start: i, chars: [ch], space });
    });
    return out;
  }, [chars]);

  useEffect(() => {
    const box = boxRef.current;
    const el = box?.querySelector<HTMLElement>("[data-caret]");
    if (!box || !el) return;
    // Scroll only the passage box (scrollIntoView would also move the page).
    const top = el.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top > box.scrollTop + box.clientHeight - 2.5 * el.offsetHeight) {
      box.scrollTo({ top: Math.max(0, top - el.offsetHeight), behavior: "smooth" });
    }
  }, [caret]);

  const sigOf = (start: number, len: number) => {
    let s = "";
    for (let i = start; i < start + len; i++) s += states[i]?.[0] ?? "p";
    return s;
  };
  const done = caret >= chars.length;

  return (
    <div
      ref={boxRef}
      lang={lang}
      className={cn(
        // Phones: about four lines, so the line being typed stays above the keyboard.
        "relative max-h-[9.5rem] select-none overflow-y-auto whitespace-pre-wrap text-xl leading-[1.9] sm:max-h-[22rem] sm:leading-[2.2] md:text-2xl",
        mono && "font-mono tracking-tight",
      )}
      aria-label="Passage to type"
      onCopy={(e) => e.preventDefault()}
    >
      {runs.map((r) => {
        const inRun = caret >= r.start && caret < r.start + r.chars.length;
        return (
          <Run
            key={r.start}
            chars={r.chars}
            sig={sigOf(r.start, r.chars.length)}
            caretAt={inRun ? caret - r.start : -1}
            focused={focused}
            isSpace={r.space}
          />
        );
      })}
      {done && (
        <span data-caret>
          {extra && (
            <span className="rounded-sm bg-red-100 text-red-600 opacity-80 dark:bg-red-950/60 dark:text-red-400">
              {extra}
            </span>
          )}
          <Caret active={focused} />
        </span>
      )}
    </div>
  );
});
