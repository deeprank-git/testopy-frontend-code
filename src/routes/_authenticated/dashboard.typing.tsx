import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Gauge, Keyboard, Target, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LANGUAGE_LABELS, LAYOUT_LABELS, testOf } from "@/lib/typing/types";
import { myTypingAttempts } from "@/services/typingService";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/typing")({
  head: () => ({ meta: [{ title: "My Typing Tests | Testopy" }] }),
  component: DashboardTyping,
});

function DashboardTyping() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-typing-attempts"],
    queryFn: myTypingAttempts,
  });
  const attempts = data?.data ?? [];
  const bests = data?.bests ?? [];
  const topSpeed = bests.reduce((m, b) => Math.max(m, b.netWpm), 0);
  const avgAccuracy = attempts.length
    ? Math.round((attempts.reduce((s, a) => s + a.accuracy, 0) / attempts.length) * 10) / 10
    : 0;
  const passed = attempts.filter((a) => a.passed).length;

  const stats = [
    {
      label: "Tests taken",
      value: attempts.length,
      icon: Keyboard,
      clr: "text-blue-600",
      tint: "from-blue-500/10 to-blue-500/5",
    },
    {
      label: "Best speed",
      value: `${topSpeed} WPM`,
      icon: Gauge,
      clr: "text-violet-600",
      tint: "from-violet-500/10 to-violet-500/5",
    },
    {
      label: "Avg accuracy",
      value: `${avgAccuracy}%`,
      icon: Target,
      clr: "text-emerald-600",
      tint: "from-emerald-500/10 to-emerald-500/5",
    },
    {
      label: "Passed",
      value: passed,
      icon: Trophy,
      clr: "text-amber-600",
      tint: "from-amber-500/10 to-amber-500/5",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-gradient-primary">
              Typing Tests
            </h1>
            <Keyboard className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Your typing results, personal bests and progress.
          </p>
        </div>
        <Button asChild>
          <Link to="/typing">Take a typing test</Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : isError ? (
        <Card className="p-10 text-center">
          <p className="text-sm text-muted-foreground">Couldn't load your typing results.</p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            Retry
          </Button>
        </Card>
      ) : attempts.length === 0 ? (
        <Card className="flex flex-col items-center p-12 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-muted">
            <Keyboard className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="mt-4 font-semibold">No typing tests yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Practise in English, हिन्दी or বাংলা — your results will appear here.
          </p>
          <Button className="mt-4" asChild>
            <Link to="/typing">Browse typing tests</Link>
          </Button>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((s) => (
              <Card key={s.label} className="flex items-center gap-3 p-3">
                <div
                  className={cn(
                    "grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br",
                    s.tint,
                  )}
                >
                  <s.icon className={cn("h-5 w-5", s.clr)} />
                </div>
                <div>
                  <div className="text-[11px] text-muted-foreground">{s.label}</div>
                  <div className="font-display text-lg font-extrabold leading-tight">{s.value}</div>
                </div>
              </Card>
            ))}
          </div>

          <section>
            <h2 className="mb-3 font-semibold">Personal bests</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {bests.map((b) => (
                <Card key={b.test._id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    {b.test.slug ? (
                      <Link
                        to="/typing/$slug"
                        params={{ slug: b.test.slug }}
                        className="line-clamp-2 text-sm font-semibold hover:text-primary"
                        lang={b.test.language}
                      >
                        {b.test.title}
                      </Link>
                    ) : (
                      <span className="text-sm font-semibold text-muted-foreground">
                        Removed test
                      </span>
                    )}
                    {b.test.language && (
                      <Badge variant="secondary">{LANGUAGE_LABELS[b.test.language]}</Badge>
                    )}
                  </div>
                  <div className="mt-3 flex items-end gap-4">
                    <div>
                      <div className="font-display text-2xl font-extrabold text-primary">
                        {b.netWpm}
                      </div>
                      <div className="text-[11px] text-muted-foreground">best net WPM</div>
                    </div>
                    <div>
                      <div className="font-semibold">{b.accuracy}%</div>
                      <div className="text-[11px] text-muted-foreground">accuracy</div>
                    </div>
                    <div>
                      <div className="font-semibold">{b.attempts}</div>
                      <div className="text-[11px] text-muted-foreground">attempts</div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-semibold">All attempts</h2>
            <Card className="overflow-hidden">
              <div className="hidden grid-cols-12 gap-3 border-b bg-muted/30 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground md:grid">
                <div className="col-span-4">Test</div>
                <div className="col-span-2">Date</div>
                <div className="col-span-1">Net WPM</div>
                <div className="col-span-1">Accuracy</div>
                <div className="col-span-2">Mistakes</div>
                <div className="col-span-2 text-right">Result</div>
              </div>
              <div className="divide-y">
                {attempts.map((a) => {
                  const t = testOf(a);
                  return (
                    <div
                      key={a._id}
                      className="grid grid-cols-2 items-center gap-2 px-4 py-3 text-sm md:grid-cols-12 md:gap-3"
                    >
                      <div className="col-span-2 min-w-0 md:col-span-4">
                        <p className="truncate font-medium" lang={t?.language}>
                          {t?.title ?? "Removed test"}
                        </p>
                        {t && (
                          <p className="text-xs text-muted-foreground">
                            {LANGUAGE_LABELS[t.language]} · {LAYOUT_LABELS[t.keyboardLayout]}
                          </p>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground md:col-span-2 md:text-sm">
                        {a.submittedAt
                          ? format(new Date(a.submittedAt), "dd MMM yyyy, h:mm a")
                          : "—"}
                      </div>
                      <div className="text-right font-semibold md:col-span-1 md:text-left">
                        {a.netWpm}{" "}
                        <span className="text-xs font-normal text-muted-foreground md:hidden">
                          WPM
                        </span>
                      </div>
                      <div className="md:col-span-1">{a.accuracy}%</div>
                      <div className="text-right text-xs text-muted-foreground md:col-span-2 md:text-left md:text-sm">
                        {a.majorMistakes} major · {a.minorMistakes} minor
                      </div>
                      <div className="col-span-2 flex items-center justify-end gap-2 md:col-span-2">
                        <Badge
                          className={cn(
                            a.passed
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-red-100 text-red-700 hover:bg-red-100 dark:bg-red-950 dark:text-red-300",
                          )}
                        >
                          {a.passed ? "Pass" : "Fail"}
                        </Badge>
                        <Button size="sm" variant="outline" className="h-8" asChild>
                          <Link to="/typing/result/$attemptId" params={{ attemptId: a._id }}>
                            View
                          </Link>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </section>
        </>
      )}
    </div>
  );
}
