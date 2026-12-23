import { Link } from "@tanstack/react-router";
import { BarChart3, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatScore,
  formatTimeLeft,
  openAttemptLabel,
  type AttemptSummary,
} from "@/lib/attempt-status";
import { cn } from "@/lib/utils";

/**
 * A test card's actions, by the student's own attempts:
 * unfinished → status line + Resume; finished before → View Result + Retake;
 * otherwise the plain start button (`startLabel`).
 */
export function TestActionButtons({
  summary,
  startLabel,
  onStart,
  className,
}: {
  summary?: AttemptSummary;
  startLabel: string;
  onStart: () => void;
  className?: string;
}) {
  if (summary?.open) {
    const left = formatTimeLeft(summary.open.remainingSeconds);
    return (
      <div className={cn("space-y-1.5", className)}>
        <p className="text-xs font-medium text-amber-700">
          {openAttemptLabel(summary.open)}
          {left && ` · ${left}`}
        </p>
        <Button className="w-full" onClick={onStart}>
          <Play className="h-4 w-4 mr-1.5 fill-current" />
          Resume Test
        </Button>
      </div>
    );
  }
  if (summary?.lastCompleted) {
    const score = formatScore(summary.lastCompleted);
    return (
      <div className={cn("space-y-1.5", className)}>
        <p className="text-xs font-medium text-emerald-700">
          Completed
          {score && ` · ${score}`}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" asChild>
            <Link to="/result/$attemptId" params={{ attemptId: summary.lastCompleted._id }}>
              <BarChart3 className="h-4 w-4 mr-1.5" />
              View Result
            </Link>
          </Button>
          <Button onClick={onStart}>
            <RotateCcw className="h-4 w-4 mr-1.5" />
            Retake
          </Button>
        </div>
      </div>
    );
  }
  return (
    <Button className={cn("w-full", className)} onClick={onStart}>
      {startLabel}
    </Button>
  );
}
