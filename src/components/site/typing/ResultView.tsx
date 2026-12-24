import { Link } from "@tanstack/react-router";
import { CheckCircle2, LogIn, RotateCcw, Trophy, XCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { formatDuration, type ReviewWord, type TypingAttempt } from "@/lib/typing/types";
import { cn } from "@/lib/utils";

type TestInfo = {
  slug?: string;
  title?: string;
  language: string;
  targetWpm: number;
  passAccuracy: number;
};

function Stat({
  label,
  value,
  sub,
  big,
}: {
  label: string;
  value: string | number;
  sub?: string;
  big?: boolean;
}) {
  return (
    <div className="rounded-xl border bg-card p-3 text-center">
      <div
        className={cn(
          "font-display font-extrabold tabular-nums",
          big ? "text-3xl text-primary" : "text-xl",
        )}
      >
        {value}
      </div>
      <div className="mt-0.5 text-xs font-medium text-muted-foreground">{label}</div>
      {sub && <div className="text-[11px] text-muted-foreground/80">{sub}</div>}
    </div>
  );
}

const REVIEW_CLASS: Record<ReviewWord["status"], string> = {
  correct: "",
  minor: "rounded bg-amber-100 px-0.5 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  major:
    "rounded bg-red-100 px-0.5 text-red-800 line-through decoration-red-500 dark:bg-red-950/50 dark:text-red-200",
  missing: "rounded bg-muted px-0.5 text-muted-foreground line-through",
  extra: "rounded bg-red-100 px-0.5 italic text-red-700 dark:bg-red-950/50 dark:text-red-300",
};

const REVIEW_TIP: Record<ReviewWord["status"], (w: ReviewWord) => string> = {
  correct: () => "",
  minor: (w) =>
    w.note === "spacing"
      ? `Half mistake (spacing) - you typed “${w.typed}”`
      : w.note === "transposed"
        ? `Half mistake (words swapped) - you typed “${w.typed}”`
        : w.note === "repeated"
          ? "Half mistake - word typed twice"
          : `Half mistake (case/punctuation) - you typed “${w.typed}”`,
  major: (w) => `Wrong word - you typed “${w.typed}”`,
  missing: () => "Skipped word",
  extra: () => "Extra word, not in the passage",
};

function ReviewWordSpan({ w }: { w: ReviewWord }) {
  const text = w.status === "extra" || !w.expected ? w.typed : w.expected;
  if (w.status === "correct") return <span>{text} </span>;
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={cn("cursor-help", REVIEW_CLASS[w.status])} tabIndex={0}>
            {text}
          </span>
        </TooltipTrigger>
        <TooltipContent>{REVIEW_TIP[w.status](w)}</TooltipContent>
      </Tooltip>
      {w.status === "major" && (
        <span className="ml-0.5 text-sm font-medium text-red-700 dark:text-red-300">{w.typed}</span>
      )}{" "}
    </>
  );
}

export function ResultView({
  attempt,
  test,
  isGuest,
  onRetry,
  allTestsTo = "/typing-test",
}: {
  attempt: TypingAttempt;
  test: TestInfo;
  isGuest?: boolean;
  onRetry?: () => void;
  /** Where "All typing tests" goes — the dashboard keeps students inside it. */
  allTestsTo?: "/typing-test" | "/dashboard/typing-test";
}) {
  const review = attempt.review ?? [];
  const passed = attempt.passed;

  return (
    <div className="space-y-5">
      <Card
        className={cn(
          "flex flex-col items-center gap-2 p-6 text-center sm:flex-row sm:text-left",
          passed
            ? "border-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20"
            : "border-red-200 bg-red-50/60 dark:bg-red-950/20",
        )}
      >
        {passed ? (
          <CheckCircle2 className="h-10 w-10 shrink-0 text-emerald-600" />
        ) : (
          <XCircle className="h-10 w-10 shrink-0 text-red-500" />
        )}
        <div className="sm:ml-3">
          <p className="font-display text-xl font-extrabold">
            {passed ? "Passed" : attempt.qualified === false ? "Doesn't count" : "Not passed yet"}
          </p>
          <p className="text-sm text-muted-foreground">
            {attempt.qualified === false
              ? "This attempt doesn't count for a pass or the leaderboard. Type for at least a minute and submit before time runs out."
              : `To pass: at least ${test.targetWpm} net WPM with ${test.passAccuracy}% accuracy.`}
            {test.title && <span className="block">{test.title}</span>}
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Net speed" value={attempt.netWpm} sub="WPM" big />
        <Stat label="Accuracy" value={`${attempt.accuracy}%`} />
        <Stat label="Gross speed" value={attempt.grossWpm} sub="WPM" />
        <Stat label="Characters" value={attempt.cpm} sub="per minute" />
        <Stat
          label="Words typed"
          value={attempt.typedWords}
          sub={`${attempt.correctWords} correct`}
        />
        <Stat label="Major mistakes" value={attempt.majorMistakes} />
        <Stat label="Minor mistakes" value={attempt.minorMistakes} />
        <Stat label="Time" value={formatDuration(attempt.elapsedSeconds)} />
      </div>

      {isGuest && (
        <Card className="flex flex-col items-center gap-3 p-4 sm:flex-row">
          <LogIn className="h-5 w-5 shrink-0 text-primary" />
          <p className="flex-1 text-sm">
            Log in to save your results, track progress and appear on the leaderboard.
          </p>
          <Button size="sm" asChild>
            <Link to="/auth" search={{ mode: "login" } as never}>
              Log in
            </Link>
          </Button>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {onRetry && (
          <Button onClick={onRetry}>
            <RotateCcw className="mr-1.5 h-4 w-4" /> Try again
          </Button>
        )}
        {test.slug && (
          <Button variant="outline" asChild>
            <Link to="/typing-test/$slug" params={{ slug: test.slug }} hash="leaderboard">
              <Trophy className="mr-1.5 h-4 w-4" /> Leaderboard
            </Link>
          </Button>
        )}
        <Button variant="ghost" asChild>
          <Link to={allTestsTo}>All typing tests</Link>
        </Button>
      </div>

      <Card className="p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Your typing, word by word</h2>
          <div className="flex flex-wrap gap-2 text-[11px]">
            <span className={cn(REVIEW_CLASS.minor, "px-1.5")}>minor</span>
            <span className={cn(REVIEW_CLASS.major, "px-1.5")}>wrong</span>
            <span className={cn(REVIEW_CLASS.missing, "px-1.5")}>skipped</span>
            <span className={cn(REVIEW_CLASS.extra, "px-1.5")}>extra</span>
          </div>
        </div>
        {review.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Nothing was typed.</p>
        ) : (
          <TooltipProvider delayDuration={150}>
            <p lang={test.language} className="mt-3 wrap-anywhere text-lg leading-loose">
              {review.map((w, i) => (
                <ReviewWordSpan key={i} w={w} />
              ))}
            </p>
          </TooltipProvider>
        )}
      </Card>
    </div>
  );
}
