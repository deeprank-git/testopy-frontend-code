import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Circle,
  ClipboardList,
  Flame,
  Gauge,
  Keyboard,
  Medal,
  Newspaper,
  PlayCircle,
  Target,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { CountUp, EASE } from "@/components/brand/motion";
import { CategoryGlyph } from "@/components/brand/category-visuals";
import { ExamLogo } from "@/components/brand/ExamLogo";
import * as testService from "@/services/testService";
import * as testAttemptService from "@/services/testAttemptService";
import * as testSeriesService from "@/services/testSeriesService";
import * as currentAffairsService from "@/services/currentAffairsService";
import type { CurrentAffairsStreak } from "@/services/currentAffairsService";
import { unwrapList } from "@/lib/api-unwrap";
import { useAuth } from "@/hooks/use-auth";
import { ArticleImage } from "@/components/site/ArticleImage";
import { TypingThumb } from "@/components/site/typing/TypingTestCard";
import * as typingService from "@/services/typingService";
import { LANGUAGE_LABELS, formatDuration } from "@/lib/typing/types";
import { recommendTests, testSeriesId } from "@/lib/recommended-tests";
import { seriesLogo } from "@/lib/series-logo";
import { StudyMaterialThumbnail } from "@/components/site/study-material/StudyMaterialThumbnail";
import * as studyMaterialService from "@/services/studyMaterialService";
import { contentTypeLabel } from "@/lib/study-material";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: Dashboard,
});

// Clickable preview tiles in the Mock Tests / Typing / Study Material / Current
// Affairs sections: lift, tinted border and shadow on hover.
const TILE_CLASS =
  "group flex flex-col gap-2 rounded-lg border border-transparent p-1.5 transition duration-200 hover:-translate-y-1 hover:border-primary/40 hover:bg-primary/5 hover:shadow-elevate";

const WEEKDAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];

function toDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getActiveDayKeys(completedAttempts: { submittedAt?: string }[]): Set<string> {
  const keys = new Set<string>();
  for (const a of completedAttempts) {
    if (a.submittedAt) keys.add(toDayKey(new Date(a.submittedAt)));
  }
  return keys;
}

function computeStreak(activeDays: Set<string>, today: Date): number {
  const todayKey = toDayKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toDayKey(yesterday);

  let cursor: Date;
  if (activeDays.has(todayKey)) {
    cursor = new Date(today);
  } else if (activeDays.has(yesterdayKey)) {
    cursor = new Date(yesterday);
  } else {
    return 0;
  }

  let streak = 0;
  while (activeDays.has(toDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getLastSevenDays(today: Date): Date[] {
  const days: Date[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(d);
  }
  return days;
}

type SeriesRef = { _id?: string; name?: string; logo?: string; image?: string };

type Attempt = {
  _id: string;
  status: string;
  score?: number;
  correctCount?: number;
  wrongCount?: number;
  startedAt?: string;
  submittedAt?: string;
  test?: {
    _id: string;
    title?: string;
    totalMarks?: number;
    duration?: number;
    testSeries?: SeriesRef | string;
  };
};

const isDone = (a: Attempt) => a.status === "completed" || a.status === "auto-submitted";
const pctOf = (a: Attempt) =>
  a.test?.totalMarks ? Math.max(0, (Number(a.score) / Number(a.test.totalMarks)) * 100) : 0;
const seriesOf = (a: Attempt) =>
  typeof a.test?.testSeries === "object" ? a.test.testSeries : undefined;
const seriesName = (a: Attempt) => seriesOf(a)?.name;

/** The test series' uploaded logo (or its category's); an icon when neither has one. */
function SeriesTile({ series, title }: { series?: SeriesRef | null; title?: string }) {
  const name = series?.name ?? title ?? "";
  const image = seriesLogo(series);
  return image ? (
    <ExamLogo name={name} image={image} className="h-10 w-10" />
  ) : (
    <CategoryGlyph name={name} className="h-10 w-10 rounded-xl" />
  );
}

function Kpi({
  icon: Icon,
  value,
  suffix,
  label,
  tone,
}: {
  icon: LucideIcon;
  value: number;
  suffix?: string;
  label: string;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 md:p-5">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tone}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="mt-4 font-display text-2xl font-extrabold tracking-tight tabular md:text-3xl">
        <CountUp
          value={value}
          format={(n) => (Number.isInteger(value) ? Math.round(n).toString() : n.toFixed(1))}
        />
        {suffix && (
          <span className="ml-0.5 text-base font-bold text-muted-foreground">{suffix}</span>
        )}
      </div>
      <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

/** Score % of the most recent completed attempts, oldest → newest. */
function ScoreBars({ attempts }: { attempts: Attempt[] }) {
  const reduce = useReducedMotion();
  if (attempts.length === 0) {
    return (
      <div className="grid h-44 place-items-center rounded-2xl border border-dashed border-border text-center">
        <div>
          <BarChart3 className="mx-auto h-6 w-6 text-muted-foreground/50" />
          <p className="mt-2 text-sm text-muted-foreground">
            Complete a mock test to see your score trend.
          </p>
        </div>
      </div>
    );
  }
  return (
    // Faint 25% gridlines behind the bars, like an analytics chart.
    <div className="flex h-44 items-end gap-1.5 sm:gap-2 bg-[linear-gradient(to_top,var(--border)_1px,transparent_1px)] bg-[length:100%_25%]">
      {attempts.map((a, i) => {
        const v = Math.round(pctOf(a));
        return (
          <Link
            key={a._id}
            to="/result/$attemptId"
            params={{ attemptId: a._id }}
            className="group relative flex h-full min-w-0 flex-1 flex-col justify-end"
            title={`${a.test?.title ?? "Test"} - ${v}%`}
          >
            <span className="mb-1 text-center text-[10px] font-semibold text-muted-foreground opacity-0 transition group-hover:opacity-100 tabular">
              {v}%
            </span>
            <motion.span
              className="block w-full rounded-t-[10px] bg-linear-to-t from-primary via-brand-lilac to-[#b7a3ff] shadow-[0_6px_16px_-8px_rgb(112_71_245/0.6)] transition-[filter] duration-200 group-hover:brightness-110"
              style={{ height: `${Math.max(4, v)}%`, transformOrigin: "bottom" }}
              initial={reduce ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.7, ease: EASE, delay: i * 0.05 }}
            />
          </Link>
        );
      })}
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();

  const { data: attemptsRes } = useQuery({
    queryKey: ["my-attempts"],
    queryFn: () => testAttemptService.getMyAttempts(),
  });
  const allAttempts = unwrapList<Attempt>(attemptsRes);

  const { data: caRes } = useQuery({
    queryKey: ["dashboard-home-ca"],
    queryFn: () => currentAffairsService.getCurrentAffairs({ limit: 3, fields: "summary" }),
  });
  const currentAffairs = unwrapList<any>(caRes);

  // Names/logos only, so the summary list (a fraction of the full catalogue).
  const { data: seriesRes } = useQuery({
    queryKey: ["dashboard-home-series"],
    queryFn: () => testSeriesService.getTestSeries({ fields: "summary" }),
  });
  const seriesById = useMemo(() => {
    const map = new Map<string, any>();
    unwrapList<any>(seriesRes).forEach((s) => map.set(s._id, s));
    return map;
  }, [seriesRes]);

  // Published mock tests; recommendations skip ones already attempted.
  const { data: mockRes } = useQuery({
    queryKey: ["dashboard-home-mock"],
    queryFn: () => testService.getTests({ paperType: "mock", isPublished: true, isActive: true }),
  });
  const attemptedTestIds = new Set(allAttempts.map((a) => a.test?._id));
  const { recommended, available: availableMocks } = recommendTests(
    unwrapList<any>(mockRes),
    seriesById,
    attemptedTestIds,
  );

  // The API lists featured typing tests first; this row wants the newest.
  const { data: typingRes } = useQuery({
    queryKey: ["dashboard-home-typing"],
    queryFn: () => typingService.listTypingTests({ limit: 20 }),
  });
  const typingTests = [...(typingRes?.data ?? [])]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 3);

  // Default sort is newest first.
  const { data: pdfRes } = useQuery({
    queryKey: ["dashboard-home-pdfs"],
    queryFn: () => studyMaterialService.listPdfs({}),
  });
  const studyMaterial = (pdfRes?.data ?? []).slice(0, 3);

  // Every figure below is computed from this student's own attempts.
  const completed = allAttempts.filter(isDone);
  const inProgress = allAttempts.find((a) => a.status === "in-progress" || a.status === "paused");
  const today = new Date();
  const activeDayKeys = getActiveDayKeys(completed);
  const streak = computeStreak(activeDayKeys, today);
  const last7Days = getLastSevenDays(today);
  const todayKey = toDayKey(today);
  const avgScore = completed.length
    ? Math.round((completed.reduce((s, a) => s + pctOf(a), 0) / completed.length) * 10) / 10
    : 0;
  const answered = completed.reduce((s, a) => s + (a.correctCount ?? 0) + (a.wrongCount ?? 0), 0);
  const correct = completed.reduce((s, a) => s + (a.correctCount ?? 0), 0);
  const accuracy = answered ? Math.round((correct / answered) * 1000) / 10 : 0;
  const recentDone = [...completed]
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""))
    .slice(-10);

  // Typing stats — same query (and cache) as the dashboard's Typing page.
  const { data: typingAttemptsRes } = useQuery({
    queryKey: ["my-typing-attempts"],
    queryFn: typingService.myTypingAttempts,
  });
  const typingAttempts = typingAttemptsRes?.data ?? [];
  const typingBestWpm = (typingAttemptsRes?.bests ?? []).reduce((m, b) => Math.max(m, b.netWpm), 0);
  const typedToday = typingAttempts.some(
    (a: any) => a.createdAt && toDayKey(new Date(a.createdAt)) === todayKey,
  );

  // Same query key as the dashboard's current-affairs streak widget.
  const { data: caStreak } = useQuery({
    queryKey: ["current-affairs-streak"],
    queryFn: () => currentAffairsService.getCurrentAffairsStreak(),
  });
  const readToday = !!(caStreak?.data as CurrentAffairsStreak | undefined)?.weekActivity?.some(
    (d) => d.date === todayKey && d.completed,
  );

  // Today's plan: ticks come from real activity today.
  const testedToday = activeDayKeys.has(todayKey);
  const plan = [
    { label: "Complete a mock test", done: testedToday, to: "/dashboard/mock-tests" as const },
    { label: "Practise a typing passage", done: typedToday, to: "/dashboard/typing-test" as const },
    {
      label: "Read today's current affairs",
      done: readToday,
      to: "/dashboard/current-affairs" as const,
    },
  ];

  const name = user?.name?.split(" ")[0] ?? "Aspirant";
  const hour = today.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Welcome */}
      <section className="surface-ink relative overflow-hidden rounded-[28px] p-6 md:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07] invert mask-fade-radial"
        />
        <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <div className="text-sm text-white/50">
              {today.toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </div>
            <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white md:text-4xl">
              {greeting}, {name}.
            </h1>
            <p className="mt-2 max-w-md text-white/60">
              {completed.length === 0
                ? "Take your first mock test to unlock your performance insights."
                : `You've completed ${completed.length} mock ${completed.length === 1 ? "test" : "tests"}. Keep the momentum going.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {inProgress?.test?._id ? (
                <Button
                  className="h-auto min-h-11 max-w-full rounded-full bg-white px-6 py-2 text-ink hover:bg-white/90"
                  asChild
                >
                  <Link to="/test/$testId/instructions" params={{ testId: inProgress.test._id }}>
                    <PlayCircle className="mr-1.5 h-4 w-4 shrink-0" />
                    {/* Phones: up to two lines, so the test name stays readable. */}
                    <span className="min-w-0 max-sm:line-clamp-2 max-sm:whitespace-normal sm:max-w-[20rem] sm:truncate">
                      Resume: {inProgress.test.title ?? "your test"}
                    </span>
                  </Link>
                </Button>
              ) : (
                <Button
                  className="h-11 rounded-full bg-white px-6 text-ink hover:bg-white/90"
                  asChild
                >
                  <Link to="/dashboard/mock-tests">
                    <PlayCircle className="mr-1.5 h-4 w-4" /> Start a mock test
                  </Link>
                </Button>
              )}
              <Button
                variant="outline"
                className="h-11 rounded-full border-white/15 bg-white/5 px-6 text-white hover:bg-white/10 hover:text-white"
                asChild
              >
                <Link to="/dashboard/rank">
                  <Medal className="mr-1.5 h-4 w-4" /> My All-India rank
                </Link>
              </Button>
            </div>
          </div>

          <div className="glass-ink rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-linear-to-br from-brand-amber to-brand-coral text-white">
                  <Flame className="h-5 w-5" />
                </span>
                <div>
                  <div className="font-display text-2xl font-extrabold leading-none text-white tabular">
                    {streak}
                  </div>
                  <div className="text-xs text-white/50">day test streak</div>
                </div>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-7 gap-1.5">
              {last7Days.map((d) => {
                const key = toDayKey(d);
                const active = activeDayKeys.has(key);
                const isToday = key === todayKey;
                return (
                  <div key={key} className="flex flex-col items-center gap-1.5">
                    <span
                      className={`grid aspect-square w-full place-items-center rounded-lg ${
                        active
                          ? "bg-linear-to-br from-brand-amber to-brand-coral text-white"
                          : isToday
                            ? "border border-dashed border-white/30"
                            : "bg-white/5"
                      }`}
                    >
                      {active && <Flame className="h-3.5 w-3.5" />}
                    </span>
                    <span
                      className={`text-[10px] ${isToday ? "font-bold text-white" : "text-white/40"}`}
                    >
                      {WEEKDAY_LETTERS[d.getDay()]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-5">
        <Kpi
          icon={ClipboardList}
          value={allAttempts.length}
          label="Tests attempted"
          tone="bg-brand-blue/10 text-brand-blue"
        />
        <Kpi
          icon={Trophy}
          value={avgScore}
          suffix="%"
          label="Average score"
          tone="bg-brand-amber/15 text-[#b86e00]"
        />
        <Kpi
          icon={Target}
          value={accuracy}
          suffix="%"
          label="Answer accuracy"
          tone="bg-brand-green/12 text-[#0f8f5c]"
        />
        <Kpi
          icon={Gauge}
          value={typingBestWpm}
          suffix="wpm"
          label="Best typing speed"
          tone="bg-brand-violet/10 text-brand-violet"
        />
        <div className="col-span-2 lg:col-span-1">
          <Kpi
            icon={Keyboard}
            value={typingAttempts.length}
            label="Typing attempts"
            tone="bg-brand-coral/10 text-brand-coral"
          />
        </div>
      </section>

      {/* Performance + Today */}
      <section className="grid grid-cols-1 gap-4 [&>*]:min-w-0 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Score trend</h2>
              <p className="text-xs text-muted-foreground">
                Your last {recentDone.length || ""} completed mock tests (% of total marks)
              </p>
            </div>
            <Link
              to="/dashboard/attempted-tests"
              className="text-xs font-semibold text-primary hover:underline"
            >
              All attempts
            </Link>
          </div>
          <div className="mt-6">
            <ScoreBars attempts={recentDone} />
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
          <h2 className="font-display text-lg font-bold">Today's plan</h2>
          <p className="text-xs text-muted-foreground">Ticks update from what you've done today.</p>
          <ul className="mt-4 space-y-2">
            {plan.map((p) => (
              <li key={p.label}>
                <Link
                  to={p.to}
                  className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-3 text-sm transition hover:border-primary/40 hover:bg-primary-soft/50"
                >
                  {p.done ? (
                    <CheckCircle2 className="h-5 w-5 text-brand-green" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground/50" />
                  )}
                  <span className={p.done ? "text-muted-foreground line-through" : "font-medium"}>
                    {p.label}
                  </span>
                  <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Recent activity + Recommended */}
      <section className="grid grid-cols-1 gap-4 [&>*]:min-w-0 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
          <h2 className="font-display text-lg font-bold">Recent activity</h2>
          {allAttempts.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              No attempts yet - your history will appear here.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {allAttempts.slice(0, 5).map((a) => {
                const done = isDone(a);
                const v = Math.round(pctOf(a));
                const row = (
                  <>
                    <SeriesTile series={seriesOf(a)} title={a.test?.title} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">
                        {a.test?.title ?? "Test"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {seriesName(a) ? `${seriesName(a)} · ` : ""}
                        {new Date(a.submittedAt ?? a.startedAt ?? Date.now()).toLocaleDateString(
                          "en-IN",
                          { day: "numeric", month: "short" },
                        )}
                      </div>
                    </div>
                    {done ? (
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold tabular ${v >= 60 ? "bg-brand-green/12 text-[#0f8f5c]" : v >= 35 ? "bg-brand-amber/15 text-[#b86e00]" : "bg-brand-coral/10 text-brand-coral"}`}
                      >
                        {v}%
                      </span>
                    ) : (
                      <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium capitalize text-muted-foreground">
                        {a.status.replace("-", " ")}
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={a._id}>
                    {done ? (
                      <Link
                        to="/result/$attemptId"
                        params={{ attemptId: a._id }}
                        className="flex items-center gap-3 py-3 hover:opacity-80"
                      >
                        {row}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 py-3">{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Recommended practice</h2>
            <Link
              to="/dashboard/mock-tests"
              className="text-xs font-semibold text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <p className="text-xs text-muted-foreground">Popular tests you haven't attempted yet.</p>
          <ul className="mt-3 space-y-2">
            {recommended.map((t) => {
              const series = seriesById.get(testSeriesId(t) ?? "");
              return (
                <li key={t._id}>
                  <Link
                    to="/test/$testId/instructions"
                    params={{ testId: t._id }}
                    className="group flex items-center gap-3 rounded-2xl border border-border p-3 transition hover:border-primary/40 hover:shadow-elevate"
                  >
                    <SeriesTile series={series} title={t.title} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold group-hover:text-primary">
                        {t.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {series?.name ? `${series.name} · ` : ""}
                        {t.totalQuestions ?? 0} Qs · {t.duration ?? 0} min
                      </div>
                    </div>
                    <PlayCircle className="h-5 w-5 text-muted-foreground transition group-hover:text-primary" />
                  </Link>
                </li>
              );
            })}
            {mockRes && seriesRes && recommended.length === 0 && (
              <li className="text-sm text-muted-foreground">
                {availableMocks > 0
                  ? "You've attempted every available mock test. 🎉"
                  : "No mock tests available yet."}
              </li>
            )}
          </ul>
        </div>
      </section>

      {/* Continue learning */}
      <section className="grid grid-cols-1 gap-4 [&>*]:min-w-0 lg:grid-cols-3">
        <MiniList title="Typing tests" icon={Keyboard} to="/dashboard/typing-test">
          {typingTests.map((t) => (
            <Link
              key={t._id}
              to="/dashboard/typing-test/$slug"
              params={{ slug: t.slug }}
              className="group flex items-center gap-3"
            >
              <TypingThumb test={t} className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="min-w-0">
                <div
                  className="truncate text-sm font-medium group-hover:text-primary"
                  lang={t.language}
                >
                  {t.title}
                </div>
                <div className="text-xs text-muted-foreground">
                  {LANGUAGE_LABELS[t.language] ?? t.language} · {formatDuration(t.durationSeconds)}{" "}
                  · {t.targetWpm} WPM
                </div>
              </div>
            </Link>
          ))}
        </MiniList>
        <MiniList title="Study material" icon={BookOpen} to="/study-material">
          {studyMaterial.map((p) => (
            <Link
              key={p._id}
              to="/study-material/$slug"
              params={{ slug: p.slug }}
              className="group flex items-center gap-3"
            >
              <StudyMaterialThumbnail
                thumbnail={p.thumbnail}
                title={p.title}
                compact
                className="h-12 w-12 shrink-0 rounded-xl"
              />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium group-hover:text-primary">
                  {p.title}
                </div>
                <div className="text-xs text-muted-foreground">
                  {contentTypeLabel(p.contentType)}
                </div>
              </div>
            </Link>
          ))}
        </MiniList>
        <MiniList title="Current affairs" icon={Newspaper} to="/dashboard/current-affairs">
          {currentAffairs.map((a) => (
            <Link
              key={a._id}
              to="/dashboard/current-affairs/$id"
              params={{ id: a._id }}
              className="group flex items-center gap-3"
            >
              <ArticleImage image={a.image} alt="" className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="min-w-0">
                <div className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary">
                  {a.title}
                </div>
                <div className="text-xs text-muted-foreground">{a.category}</div>
              </div>
            </Link>
          ))}
        </MiniList>
      </section>
    </div>
  );
}

function MiniList({
  title,
  icon: Icon,
  to,
  children,
}: {
  title: string;
  icon: LucideIcon;
  to: string;
  children: React.ReactNode;
}) {
  const items = Array.isArray(children) ? children : [children];
  return (
    <div className="rounded-3xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display font-bold">
          <Icon className="h-4 w-4 text-primary" /> {title}
        </h2>
        <Link to={to as never} className="text-xs font-semibold text-primary hover:underline">
          View all
        </Link>
      </div>
      <div className="mt-4 space-y-3.5">
        {items.length ? (
          children
        ) : (
          <p className="text-sm text-muted-foreground">Nothing here yet.</p>
        )}
      </div>
    </div>
  );
}
