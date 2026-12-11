import { createFileRoute, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { useLayoutEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Gauge,
  History,
  Keyboard,
  Target,
  Trophy,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LANGUAGE_LABELS,
  LANGUAGES,
  LAYOUT_LABELS,
  formatDuration,
  testOf,
  type Language,
  type PersonalBest,
} from "@/lib/typing/types";
import { listTypingTests, myTypingAttempts } from "@/services/typingService";
import { TypingThumb } from "@/components/site/typing/TypingTestCard";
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
  // Both lists show 3 rows, then scroll.
  const [bestsListRef, bestsMaxHeight] = useMaxHeightForRows(VISIBLE_ROWS, bests.length);
  const [attemptsListRef, attemptsMaxHeight] = useMaxHeightForRows(VISIBLE_ROWS, attempts.length);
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

          {/* Personal bests (narrow) and all attempts (wide) side by side; stacked on small screens. */}
          <div className="grid items-stretch gap-5 lg:grid-cols-5">
            <Card className="flex flex-col overflow-hidden p-0 lg:col-span-2">
              <PanelHeader
                icon={Trophy}
                iconClass="bg-amber-500/10 text-amber-600"
                title="Personal Bests"
                subtitle="Your best run on each test"
                count={bests.length}
              />
              <div
                ref={bestsListRef}
                style={{ maxHeight: bestsMaxHeight }}
                className="flex-1 divide-y overflow-y-auto [scrollbar-width:thin]"
              >
                {bests.map((b, i) => (
                  <div key={b.test._id} className="flex items-center gap-3 px-5 py-4">
                    <span
                      className={cn(
                        "grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold",
                        RANK_STYLES[i] ?? "bg-muted text-muted-foreground",
                      )}
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      {b.test.slug ? (
                        <Link
                          to="/typing/$slug"
                          params={{ slug: b.test.slug }}
                          className="block truncate text-sm font-semibold hover:text-primary"
                          lang={b.test.language}
                          title={b.test.title}
                        >
                          {b.test.title}
                        </Link>
                      ) : (
                        <span className="block truncate text-sm font-semibold text-muted-foreground">
                          Removed test
                        </span>
                      )}
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {b.test.language ? `${LANGUAGE_LABELS[b.test.language]} · ` : ""}
                        {b.attempts} {b.attempts === 1 ? "attempt" : "attempts"}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn("h-full rounded-full", accuracyBar(b.accuracy))}
                            style={{ width: `${Math.min(100, Math.max(0, b.accuracy))}%` }}
                          />
                        </div>
                        <span className="w-12 shrink-0 text-right text-[11px] font-medium text-muted-foreground">
                          {b.accuracy}%
                        </span>
                      </div>
                    </div>
                    <div className="w-20 shrink-0 rounded-lg bg-primary/5 px-2 py-2 text-center">
                      <div className="font-display text-xl font-extrabold leading-none text-primary">
                        {b.netWpm}
                      </div>
                      <div className="mt-1 whitespace-nowrap text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Best WPM
                      </div>
                    </div>
                  </div>
                ))}
                {/* Fill the remaining visible slots so a short list doesn't leave a blank panel. */}
                {Array.from({ length: Math.max(0, VISIBLE_ROWS - bests.length) }).map((_, i) => (
                  <Link
                    key={`slot-${i}`}
                    to="/typing"
                    className="group flex items-center gap-3 px-5 py-4 text-muted-foreground"
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-dashed text-xs font-bold">
                      {bests.length + i + 1}
                    </span>
                    <div className="flex-1 rounded-lg border border-dashed px-3 py-3 text-xs transition-colors group-hover:border-primary/50 group-hover:text-primary">
                      Take a new typing test to add a personal best
                    </div>
                  </Link>
                ))}
              </div>
              <div className="mt-auto border-t bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
                Retake a test to beat your best — only your fastest run counts here.
              </div>
            </Card>

            <Card className="flex flex-col overflow-hidden p-0 lg:col-span-3">
              <PanelHeader
                icon={History}
                iconClass="bg-primary/10 text-primary"
                title="All Attempts"
                subtitle="Every submitted test, latest first"
                count={attempts.length}
              />
              <div className="hidden grid-cols-[1fr_4.5rem_4.5rem_4rem_1rem] gap-3 overflow-hidden border-b bg-muted/30 px-5 py-2 [scrollbar-gutter:stable] text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid">
                <span>Test</span>
                <span className="text-right">WPM</span>
                <span className="text-right">Accuracy</span>
                <span className="text-center">Result</span>
                <span />
              </div>
              <div
                ref={attemptsListRef}
                style={{ maxHeight: attemptsMaxHeight }}
                // The header above reserves the same scrollbar gutter, so the
                // WPM / Accuracy / Result columns stay aligned once this scrolls.
                className="flex-1 divide-y overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:thin]"
              >
                {attempts.map((a) => {
                  const t = testOf(a);
                  return (
                    <Link
                      key={a._id}
                      to="/typing/result/$attemptId"
                      params={{ attemptId: a._id }}
                      className="group grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40 sm:grid-cols-[1fr_4.5rem_4.5rem_4rem_1rem]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                            a.passed
                              ? "bg-emerald-500/10 text-emerald-600"
                              : "bg-red-500/10 text-red-600",
                          )}
                        >
                          {a.passed ? (
                            <CheckCircle2 className="h-4.5 w-4.5" />
                          ) : (
                            <XCircle className="h-4.5 w-4.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p
                            className="truncate text-sm font-semibold group-hover:text-primary"
                            lang={t?.language}
                          >
                            {t?.title ?? "Removed test"}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {a.submittedAt
                              ? format(new Date(a.submittedAt), "dd MMM yyyy, h:mm a")
                              : "—"}
                            {t
                              ? ` · ${LANGUAGE_LABELS[t.language]} · ${LAYOUT_LABELS[t.keyboardLayout]}`
                              : ""}
                          </p>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            <span className="rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-medium text-red-700 dark:text-red-300">
                              {a.majorMistakes} major
                            </span>
                            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                              {a.minorMistakes} minor
                            </span>
                          </div>
                        </div>
                      </div>
                      {/* Small screens: one compact summary column */}
                      <div className="text-right sm:hidden">
                        <div className="text-sm font-bold">{a.netWpm} WPM</div>
                        <div className="text-xs text-muted-foreground">{a.accuracy}%</div>
                      </div>
                      <div className="hidden text-right text-sm font-bold sm:block">{a.netWpm}</div>
                      <div className="hidden text-right text-sm font-medium text-muted-foreground sm:block">
                        {a.accuracy}%
                      </div>
                      <div className="hidden justify-center sm:flex">
                        <span
                          className={cn(
                            "inline-flex w-14 justify-center rounded-full px-2 py-0.5 text-xs font-semibold",
                            a.passed
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
                          )}
                        >
                          {a.passed ? "Pass" : "Fail"}
                        </span>
                      </div>
                      <ChevronRight className="hidden h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary sm:block" />
                    </Link>
                  );
                })}
              </div>
            </Card>
          </div>
        </>
      )}

      <AllTypingTests bests={bests} />
    </div>
  );
}

// Gold / silver / bronze for the top three personal bests.
const RANK_STYLES = [
  "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
];

const accuracyBar = (acc: number) =>
  acc >= 90 ? "bg-emerald-500" : acc >= 70 ? "bg-amber-500" : "bg-red-500";

function PanelHeader({
  icon: Icon,
  iconClass,
  title,
  subtitle,
  count,
}: {
  icon: LucideIcon;
  iconClass: string;
  title: string;
  subtitle: string;
  count: number;
}) {
  return (
    <div className="flex items-center gap-3 border-b px-5 py-4">
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-lg", iconClass)}>
        <Icon className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display font-bold leading-tight">{title}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <Badge variant="secondary" className="shrink-0 rounded-full">
        {count}
      </Badge>
    </div>
  );
}

const VISIBLE_ROWS = 3;

/**
 * Caps a list at its first `rows` children: returns a ref for the list and the
 * max-height (px) that fits exactly those rows, re-measured when the list or
 * its width changes. Undefined (no cap) while the list has `rows` or fewer.
 */
function useMaxHeightForRows(rows: number, itemCount: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number | undefined>();
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const items = Array.from(el.children).slice(0, rows) as HTMLElement[];
      setMaxHeight(
        el.children.length > rows
          ? items.reduce((sum, item) => sum + item.offsetHeight, 0)
          : undefined,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [rows, itemCount]);
  return [ref, maxHeight] as const;
}

// Same tile style as the dashboard home's preview sections.
const TILE_CLASS =
  "group flex flex-col overflow-hidden rounded-xl border bg-card transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-elevate";

/** Every published typing test, each marked with the student's best on it. */
function AllTypingTests({ bests }: { bests: PersonalBest[] }) {
  const [language, setLanguage] = useState<Language | "all">("all");
  // Filtered by the API, so the count stays right past the first 100 tests.
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard-all-typing-tests", language],
    queryFn: () =>
      listTypingTests({ limit: 100, language: language === "all" ? undefined : language }),
    placeholderData: keepPreviousData,
  });
  const tests = data?.data ?? [];
  const total = data?.total ?? tests.length;
  const bestByTest = new Map(bests.map((b) => [b.test._id, b]));

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-col gap-3 border-b px-5 py-4 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-500/10 text-violet-600">
            <Keyboard className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-display font-bold leading-tight">
              All Typing Tests
              <Badge variant="secondary" className="rounded-full">
                {total}
              </Badge>
            </h2>
            <p className="text-xs text-muted-foreground">
              Pick a test to practise or beat your best
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by language">
          {(["all", ...LANGUAGES] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              aria-pressed={language === lang}
              lang={lang === "all" ? undefined : lang}
              className={cn(
                "rounded-full border px-3.5 py-1 text-xs font-medium transition-colors",
                language === lang
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {lang === "all" ? "All languages" : LANGUAGE_LABELS[lang]}
            </button>
          ))}
        </div>
        <Link
          to="/typing"
          className="shrink-0 text-xs font-medium text-primary hover:underline sm:ml-2"
        >
          View all →
        </Link>
      </div>
      <div className="p-5">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-56 rounded-xl" />
            ))}
          </div>
        ) : tests.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {language === "all"
              ? "No typing tests yet."
              : `No ${LANGUAGE_LABELS[language]} typing tests yet.`}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tests.map((t) => {
              const best = bestByTest.get(t._id);
              return (
                <Link
                  key={t._id}
                  to="/typing/$slug"
                  params={{ slug: t.slug }}
                  className={TILE_CLASS}
                >
                  <TypingThumb
                    test={t}
                    className="h-28 w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="min-w-0 flex-1 border-t p-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px]">
                        {LANGUAGE_LABELS[t.language] ?? t.language}
                      </Badge>
                      {best ? (
                        <Badge className="border-0 bg-primary/10 text-[10px] text-primary hover:bg-primary/10">
                          Your best: {best.netWpm} WPM
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px] font-normal">
                          Not attempted
                        </Badge>
                      )}
                    </div>
                    <div
                      className="mt-2 line-clamp-2 text-sm font-semibold leading-snug transition-colors group-hover:text-primary"
                      lang={t.language}
                    >
                      {t.title}
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {formatDuration(t.durationSeconds)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Gauge className="h-3.5 w-3.5" /> {t.targetWpm} WPM target
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
