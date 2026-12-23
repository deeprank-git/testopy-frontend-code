import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpDown,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock,
  Database,
  FileText,
  Search,
  type LucideIcon,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ExamIcon } from "@/components/site/ExamIcon";
import { TestActionButtons } from "@/components/site/TestActionButtons";
import { useMyAttempts } from "@/hooks/use-my-attempts";
import * as categoryService from "@/services/categoryService";
import * as testService from "@/services/testService";
import * as testSeriesService from "@/services/testSeriesService";
import { unwrapList } from "@/lib/api-unwrap";
import { cn } from "@/lib/utils";
import { CategoryGlyph } from "@/components/brand/category-visuals";
import { isPublishedVisible } from "@/lib/publish";
import { categoriesWithSeries, seriesWithTests, testSeriesIdOf } from "@/lib/categories";
import { seriesLogoUrl } from "@/lib/series-logo";

// Shared layout for the dashboard's Mock Tests and Previous Year Papers pages:
// exam categories (searchable) → exams in the category → tests in the exam,
// with a sort control on the test list.

type PaperType = "mock" | "previous_year";

type Category = { _id: string; name?: string };
type Series = {
  _id: string;
  name?: string;
  image?: string;
  isPublished?: boolean;
  isActive?: boolean;
  category?: { _id?: string } | string | null;
};
type TestItem = {
  _id: string;
  title?: string;
  description?: string;
  totalQuestions?: number;
  totalMarks?: number;
  duration?: number;
  attemptsCount?: number;
  createdAt?: string;
  examDate?: string | null;
  isPublished?: boolean;
  isActive?: boolean;
  testSeries?: { _id?: string } | string | null;
};

const seriesCategoryOf = (s: Series) =>
  typeof s.category === "object" ? s.category?._id : s.category;

const COPY: Record<
  PaperType,
  {
    title: string;
    subtitle: string;
    icon: LucideIcon;
    noun: string;
    nounPlural: string;
    statLabel: string;
  }
> = {
  mock: {
    title: "Mock Tests",
    subtitle: "Take mock tests to evaluate your preparation and improve your performance.",
    icon: ClipboardList,
    noun: "Mock test",
    nounPlural: "mock tests",
    statLabel: "Mock Tests Available",
  },
  previous_year: {
    title: "Previous Year Papers",
    subtitle:
      "Solve previous year papers to understand the exam pattern and boost your preparation.",
    icon: FileText,
    noun: "Previous year paper",
    nounPlural: "previous year papers",
    statLabel: "Papers Available",
  },
};

// "default" keeps the order the API returns (admin order).
const TEST_SORTS = [
  { value: "default", label: "Recommended" },
  { value: "latest", label: "Latest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "popular", label: "Most attempted" },
  { value: "shortest", label: "Shortest duration" },
  { value: "longest", label: "Longest duration" },
  { value: "name", label: "Name (A–Z)" },
] as const;
type TestSort = (typeof TEST_SORTS)[number]["value"];

// Previous year papers are dated by the exam they come from; mock tests by
// when they were added.
const dateOf = (t: TestItem, paperType: PaperType) =>
  new Date((paperType === "previous_year" ? t?.examDate : null) ?? t?.createdAt ?? 0).getTime();

const byTitle = (a: TestItem, b: TestItem) =>
  String(a?.title ?? "").localeCompare(String(b?.title ?? ""), undefined, { numeric: true });

function sortTests(list: TestItem[], sort: TestSort, paperType: PaperType) {
  const out = [...list];
  if (sort === "latest") out.sort((a, b) => dateOf(b, paperType) - dateOf(a, paperType));
  else if (sort === "oldest") out.sort((a, b) => dateOf(a, paperType) - dateOf(b, paperType));
  else if (sort === "popular") out.sort((a, b) => (b.attemptsCount ?? 0) - (a.attemptsCount ?? 0));
  else if (sort === "shortest") out.sort((a, b) => (a.duration ?? 0) - (b.duration ?? 0));
  else if (sort === "longest") out.sort((a, b) => (b.duration ?? 0) - (a.duration ?? 0));
  else if (sort === "name") out.sort(byTitle);
  return out;
}

function formatDate(d: string | null | undefined) {
  if (!d) return null;
  return new Date(d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function TestBrowser({ paperType }: { paperType: PaperType }) {
  const copy = COPY[paperType];
  const TitleIcon = copy.icon;
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [catSearch, setCatSearch] = useState("");
  const [activeSeriesId, setActiveSeriesId] = useState<string | null>(null);
  const [testSort, setTestSort] = useState<TestSort>("default");

  const { data: categoriesRes, isLoading: loadingCats } = useQuery({
    queryKey: ["mt-categories"],
    queryFn: () => categoryService.getCategories(),
  });
  const allCategories = unwrapList<Category>(categoriesRes);
  // The backend already excludes inactive categories from this endpoint, so
  // membership in this set is also how unpublished categories cascade to
  // hide their test series/tests below, with no extra category-level flag needed.
  const activeCategoryIds = useMemo(
    () => new Set(allCategories.map((c) => c._id)),
    [allCategories],
  );

  const { data: seriesRes, isLoading: loadingSeries } = useQuery({
    queryKey: ["mt-series"],
    queryFn: () => testSeriesService.getTestSeries({ isPublished: true, isActive: true }),
  });
  const allSeries = unwrapList<Series>(seriesRes);
  const series = useMemo(
    () =>
      allSeries.filter(
        (s) => isPublishedVisible(s) && activeCategoryIds.has(seriesCategoryOf(s) ?? ""),
      ),
    [allSeries, activeCategoryIds],
  );
  const activeSeries = series.find((s) => s._id === activeSeriesId) ?? null;
  const activeLogoUrl = seriesLogoUrl(activeSeries);

  const visibleSeriesIds = useMemo(() => new Set(series.map((s) => s._id)), [series]);

  const { data: testsRes, isLoading: loadingTests } = useQuery({
    queryKey: ["browser-tests", paperType],
    queryFn: () => testService.getTests({ paperType, isPublished: true, isActive: true }),
  });
  const allTests = unwrapList<TestItem>(testsRes);
  const tests = useMemo(
    () =>
      allTests.filter(
        (t) => isPublishedVisible(t) && visibleSeriesIds.has(testSeriesIdOf(t) ?? ""),
      ),
    [allTests, visibleSeriesIds],
  );
  const countBySeries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of tests) {
      const id = testSeriesIdOf(t);
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [tests]);

  // Only exams with at least one test of this type, and only categories
  // holding such an exam — otherwise most tabs lead to an empty list.
  const seriesWithAny = useMemo(() => seriesWithTests(series, tests), [series, tests]);
  const categories = useMemo(
    () => categoriesWithSeries(allCategories, seriesWithAny),
    [allCategories, seriesWithAny],
  );
  // Default to the first category once loaded — there's no "All" option.
  const resolvedCategory = activeCategory ?? categories[0]?._id ?? null;
  const activeCategoryName = categories.find((c) => c._id === resolvedCategory)?.name ?? "";

  const filteredCategories = useMemo(() => {
    if (!catSearch.trim()) return categories;
    const q = catSearch.trim().toLowerCase();
    return categories.filter((c) =>
      String(c.name ?? "")
        .toLowerCase()
        .includes(q),
    );
  }, [categories, catSearch]);

  const seriesInCategory = useMemo(
    () => seriesWithAny.filter((s) => seriesCategoryOf(s) === resolvedCategory),
    [seriesWithAny, resolvedCategory],
  );
  const loadingList = loadingCats || loadingSeries || loadingTests;

  // activeSeries is only ever set from an already-visible series card, but
  // re-check here too in case it lost its published/active status meanwhile.
  const seriesTests = useMemo(
    () =>
      activeSeries
        ? sortTests(
            tests.filter((t) => testSeriesIdOf(t) === activeSeries._id),
            testSort,
            paperType,
          )
        : [],
    [tests, activeSeries, testSort, paperType],
  );

  const { attemptsByTest } = useMyAttempts();
  const goToInstructions = (testId: string) =>
    navigate({ to: "/test/$testId/instructions", params: { testId } });

  const selectCategory = (id: string) => {
    setActiveCategory(id);
    setActiveSeriesId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-display font-extrabold flex items-center gap-2">
            <span className="text-gradient-primary">{copy.title}</span>{" "}
            <TitleIcon className="h-5 w-5 text-primary" />
          </h1>
          <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-2 gap-3">
          <Stat icon={TitleIcon} value={`${tests.length}`} label={copy.statLabel} tone="primary" />
          <Stat icon={Database} value={`${seriesWithAny.length}`} label="Exams" tone="success" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4 items-start">
        {/* Categories */}
        <Card className="p-3 h-fit">
          <h3 className="font-display font-semibold mb-2 text-sm px-1">Exam Categories</h3>
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={catSearch}
              onChange={(e) => setCatSearch(e.target.value)}
              placeholder="Search categories…"
              className="pl-8 h-8 text-sm"
            />
          </div>
          {loadingList ? (
            <div className="space-y-1.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-9 rounded-md" />
              ))}
            </div>
          ) : filteredCategories.length === 0 ? (
            <p className="text-xs text-muted-foreground px-1 py-2">
              {catSearch.trim()
                ? "No categories match your search."
                : `No ${copy.nounPlural} available yet.`}
            </p>
          ) : (
            filteredCategories.map((c) => {
              const count = seriesWithAny.filter((s) => seriesCategoryOf(s) === c._id).length;
              const active = resolvedCategory === c._id;
              return (
                <button
                  key={c._id}
                  onClick={() => selectCategory(c._id)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2.5 mt-0.5 transition-colors",
                    active ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted",
                  )}
                >
                  <CategoryGlyph name={String(c.name ?? "")} className="h-6 w-6 rounded-full" iconClassName="h-[60%] w-[60%]" />
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  <span className="text-xs text-muted-foreground">{count}</span>
                </button>
              );
            })
          )}
        </Card>

        {/* Test series for the selected category, or tests inside the selected series */}
        {!activeSeriesId ? (
          <Card className="p-4 sm:p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
              <h2 className="font-display font-bold text-lg">
                {seriesInCategory.length} Test Series
                {activeCategoryName ? ` in ${activeCategoryName}` : ""}
              </h2>
            </div>

            {loadingList ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 rounded-lg" />
                ))}
              </div>
            ) : seriesInCategory.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No {copy.nounPlural} available yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {seriesInCategory.map((s) => {
                  const logoUrl = seriesLogoUrl(s);
                  const n = countBySeries.get(s._id) ?? 0;
                  return (
                    <button
                      key={s._id}
                      onClick={() => setActiveSeriesId(s._id)}
                      className="group text-left rounded-lg border border-border p-3 flex items-center gap-3 hover:border-primary hover:shadow-elevate transition"
                    >
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt=""
                          className="h-10 w-10 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <ExamIcon name={s.name ?? "?"} />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{s.name}</div>
                        <div className="text-xs text-muted-foreground truncate">
                          {n}{" "}
                          {paperType === "previous_year" ? (n === 1 ? "Paper" : "Papers") : "Tests"}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        ) : (
          <Card className="p-4 sm:p-5">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 mb-3"
              onClick={() => setActiveSeriesId(null)}
            >
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Test Series
            </Button>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
              <h2 className="font-display font-bold text-lg">
                {activeSeries?.name ?? "Test Series"} - {copy.title}
              </h2>
              <SortSelect value={testSort} onChange={setTestSort} options={TEST_SORTS} />
            </div>

            {loadingTests ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-32 rounded-xl" />
                ))}
              </div>
            ) : seriesTests.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No {copy.nounPlural} available in this series yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {seriesTests.map((t) => {
                  const examDate = paperType === "previous_year" ? formatDate(t.examDate) : null;
                  return (
                    <div
                      key={t._id}
                      className="rounded-xl border border-border p-4 flex flex-col gap-3 hover:shadow-md transition-shadow bg-card"
                    >
                      <div className="flex items-start gap-3">
                        {activeLogoUrl ? (
                          <img
                            src={activeLogoUrl}
                            alt=""
                            className="h-10 w-10 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-xl bg-primary-soft grid place-items-center shrink-0">
                            <TitleIcon className="h-5 w-5 text-primary" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm leading-snug">{t.title}</div>
                          <div className="text-xs text-muted-foreground truncate mt-0.5">
                            {t.description ?? copy.noun}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {t.totalQuestions} Questions &nbsp;·&nbsp; {t.totalMarks} Marks
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>{t.duration} Minutes</span>
                        </div>
                        {examDate && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                            <span>Exam held on {examDate}</span>
                          </div>
                        )}
                      </div>
                      <TestActionButtons
                        className="mt-auto"
                        summary={attemptsByTest?.get(t._id)}
                        startLabel="Start Test →"
                        onStart={() => goToInstructions(t._id)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

function SortSelect<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly { value: T; label: string }[];
}) {
  return (
    <div className="flex items-center gap-2">
      <ArrowUpDown className="h-4 w-4 text-muted-foreground shrink-0" />
      <Select value={value} onValueChange={(v) => onChange(v as T)}>
        <SelectTrigger className="h-9 w-44" aria-label="Sort">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function Stat({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: LucideIcon;
  value: string;
  label: string;
  tone: "primary" | "success";
}) {
  const toneMap = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
  };
  return (
    <Card className="px-3 py-2.5 flex items-center gap-2.5 min-w-0">
      <span className={cn("h-9 w-9 rounded-lg grid place-items-center shrink-0", toneMap[tone])}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <div className="font-display font-bold leading-tight">{value}</div>
        <div className="text-[10px] text-muted-foreground leading-tight">{label}</div>
      </div>
    </Card>
  );
}
