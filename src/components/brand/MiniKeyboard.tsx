import {
  KEY_ROWS,
  INSCRIPT_BENGALI,
  INSCRIPT_HINDI,
  REMINGTON_GAIL,
  REPH,
} from "@/lib/typing/layouts";
import type { Language, Layout } from "@/lib/typing/types";
import { cn } from "@/lib/utils";

// Decorative keyboard drawn from the same key tables the typing engine uses,
// so the Hindi/Bengali illustrations show the real layout's characters.

function labelFor(code: string, language: Language, layout?: Layout): string {
  if (language === "en") {
    if (code.startsWith("Key")) return code.slice(3);
    return (
      {
        Semicolon: ";",
        Quote: "'",
        Comma: ",",
        Period: ".",
        Slash: "/",
        BracketLeft: "[",
        BracketRight: "]",
        Backslash: "\\",
      }[code] ?? ""
    );
  }
  const table =
    language === "bn"
      ? INSCRIPT_BENGALI
      : layout === "remington_gail"
        ? REMINGTON_GAIL
        : INSCRIPT_HINDI;
  const v = table[code]?.[0] ?? "";
  return v === REPH ? "र्" : v;
}

const HOME_ROW = new Set(["KeyA", "KeyS", "KeyD", "KeyF", "KeyJ", "KeyK", "KeyL", "Semicolon"]);

export function MiniKeyboard({
  language,
  layout,
  className,
  tone = "light",
  accent = "#2563eb",
}: {
  language: Language;
  layout?: Layout;
  className?: string;
  tone?: "light" | "dark";
  accent?: string;
}) {
  const rows = KEY_ROWS.slice(1, 4);
  const dark = tone === "dark";
  return (
    <div
      aria-hidden
      lang={language}
      className={cn(
        "select-none rounded-2xl p-2.5",
        dark ? "bg-white/5 ring-1 ring-white/10" : "bg-muted/70 ring-1 ring-border",
        className,
      )}
    >
      {rows.map((row, ri) => (
        <div
          key={ri}
          className="flex justify-center gap-1 [&:not(:first-child)]:mt-1"
          style={{ paddingLeft: `${ri * 4}%` }}
        >
          {row.slice(0, 10).map((code, ki) => {
            const home = HOME_ROW.has(code);
            return (
              <span
                key={code}
                style={{
                  animationDelay: `${(ri * 10 + ki) * 0.11}s`,
                  ...(home ? { color: accent } : {}),
                }}
                className={cn(
                  "grid aspect-square w-[8.4%] place-items-center rounded-md text-[clamp(8px,1.1vw,12px)] font-semibold leading-none transition-colors",
                  dark
                    ? "bg-white/[0.07] text-white/80 shadow-[inset_0_-2px_0_rgb(0_0_0/0.35)]"
                    : "bg-card text-foreground/75 shadow-[inset_0_-2px_0_rgb(16_18_26/0.08)] ring-1 ring-border/60",
                  "group-hover:animate-[keypress_2.2s_ease-in-out_infinite]",
                )}
              >
                {labelFor(code, language, layout)}
              </span>
            );
          })}
        </div>
      ))}
      <div className="mt-1 flex justify-center">
        <span
          className={cn(
            "h-3.5 w-[46%] rounded-md",
            dark ? "bg-white/[0.07]" : "bg-card ring-1 ring-border/60",
          )}
        />
      </div>
    </div>
  );
}
