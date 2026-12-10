import { KEY_ROWS, REMINGTON_GAIL, REPH, keyOutput, type KeyTable } from "@/lib/typing/layouts";
import { inscriptTable, isConvertedLayout, type Language, type Layout } from "@/lib/typing/engine";
import { cn } from "@/lib/utils";

const US_LABELS: Record<string, string> = {
  Backquote: "`",
  Digit1: "1",
  Digit2: "2",
  Digit3: "3",
  Digit4: "4",
  Digit5: "5",
  Digit6: "6",
  Digit7: "7",
  Digit8: "8",
  Digit9: "9",
  Digit0: "0",
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
};
const usLabel = (code: string) => US_LABELS[code] ?? code.replace("Key", "");

// Combining signs are shown on a dotted circle so they're visible on their own.
const show = (out: string | undefined) => {
  if (!out) return "";
  if (out === REPH) return "र्";
  return /^\p{M}/u.test(out) ? `◌${out}` : out;
};

const ROW_INDENT = ["", "pl-[3%]", "pl-[5%]", "pl-[8%]"];

/** On-screen chart of a converted layout: each key shows its normal and Shift output. */
export function KeyboardChart({
  layout,
  language,
  className,
}: {
  layout: Layout;
  language: Language;
  className?: string;
}) {
  if (!isConvertedLayout(layout)) return null;
  const table: KeyTable = layout === "remington_gail" ? REMINGTON_GAIL : inscriptTable(language);

  return (
    <div className={cn("overflow-x-auto rounded-xl border bg-muted/30 p-2", className)}>
      <div className="min-w-[640px] space-y-1" lang={language}>
        {KEY_ROWS.map((row, i) => (
          <div key={i} className={cn("flex gap-1", ROW_INDENT[i])}>
            {row.map((code) => {
              const normal = show(keyOutput(table, code, false));
              const shift = show(keyOutput(table, code, true));
              return (
                <div
                  key={code}
                  className="relative flex h-12 w-[calc((100%-48px)/13)] min-w-[44px] flex-col justify-between rounded-md border bg-background px-1 py-0.5 shadow-sm"
                  title={`${usLabel(code)}: ${normal || "—"}${shift ? ` · Shift: ${shift}` : ""}`}
                >
                  <div className="flex items-start justify-between text-[10px] leading-none">
                    <span className="font-mono text-muted-foreground/70">{usLabel(code)}</span>
                    <span className="text-xs text-primary">{shift}</span>
                  </div>
                  <span className="text-center text-base font-semibold leading-none">{normal}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
