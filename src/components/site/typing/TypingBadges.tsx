import { Globe, Keyboard, Signal, Trophy } from "lucide-react";
import { LANGUAGE_LABELS, LAYOUT_LABELS, type TypingTest } from "@/lib/typing/types";
import { cn } from "@/lib/utils";

function Chip({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-[12rem] items-center gap-1 truncate rounded-full px-2 py-0.5 text-[11px] font-medium",
        className,
      )}
    >
      {children}
    </span>
  );
}

const DIFFICULTY_CLASS = {
  easy: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  medium: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  hard: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
};

/** Language, layout, difficulty and exam chips for a typing test. */
export function TypingBadges({
  test,
  showExam = true,
  className,
}: {
  test: Pick<TypingTest, "language" | "keyboardLayout" | "difficulty" | "examName">;
  showExam?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      <Chip className="bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
        <Globe className="h-3 w-3 shrink-0" />
        {LANGUAGE_LABELS[test.language]}
      </Chip>
      <Chip className="bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
        <Keyboard className="h-3 w-3 shrink-0" />
        {LAYOUT_LABELS[test.keyboardLayout]}
      </Chip>
      <Chip className={DIFFICULTY_CLASS[test.difficulty] ?? DIFFICULTY_CLASS.medium}>
        <Signal className="h-3 w-3 shrink-0" />
        <span className="capitalize">{test.difficulty}</span>
      </Chip>
      {showExam && test.examName && (
        <Chip className="bg-muted text-muted-foreground">
          <Trophy className="h-3 w-3 shrink-0" />
          <span className="truncate">{test.examName}</span>
        </Chip>
      )}
    </div>
  );
}
