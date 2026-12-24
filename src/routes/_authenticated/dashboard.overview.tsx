import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ChevronRight, Search, BookOpen, FileText, ClipboardList, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ExamIcon } from "@/components/site/ExamIcon";
import { CategoryGlyph } from "@/components/brand/category-visuals";
import * as categoryService from "@/services/categoryService";
import * as testSeriesService from "@/services/testSeriesService";
import * as testService from "@/services/testService";
import { unwrapList } from "@/lib/api-unwrap";
import { cn } from "@/lib/utils";
import { isPublishedVisible } from "@/lib/publish";
import { categoriesWithSeries } from "@/lib/categories";
import { seriesLogo, seriesLogoUrl } from "@/lib/series-logo";

export const Route = createFileRoute("/_authenticated/dashboard/overview")({
  component: OverviewPage,
});

function OverviewPage() {
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const { data: categoriesRes, isLoading: loadingCats } = useQuery({
    queryKey: ["ov-categories"],
    queryFn: () => categoryService.getCategories(),
  });
  const allCategories = useMemo(
    () => [...unwrapList<any>(categoriesRes)].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [categoriesRes],
  );
  // The backend already excludes inactive categories from this endpoint, so
  // membership in this set is also how unpublished categories cascade to
  // hide their test series/tests below, with no extra category-level flag needed.
  const activeCategoryIds = useMemo(() => new Set(allCategories.map((c) => c._id)), [allCategories]);

  const { data: seriesRes, isLoading: loadingSeries } = useQuery({
    queryKey: ["ov-series"],
    queryFn: () => testSeriesService.getTestSeries({ isPublished: true, isActive: true }),
  });
  const allSeries = unwrapList<any>(seriesRes);
  const series = useMemo(
    () =>
      allSeries
        .filter((s) => isPublishedVisible(s) && activeCategoryIds.has(s.category?._id ?? s.category))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [allSeries, activeCategoryIds],
  );
  // Only categories with at least one published exam are listed.
  const categories = useMemo(() => categoriesWithSeries(allCategories, series), [allCategories, series]);

  const { data: testsRes, isLoading: loadingTests } = useQuery({
    queryKey: ["ov-tests"],
    queryFn: () => testService.getTests({ isPublished: true, isActive: true }),
  });
  const allTests = unwrapList<any>(testsRes);
  const visibleSeriesIds = useMemo(() => new Set(series.map((s) => s._id)), [series]);
  const visibleTests = useMemo(
    () => allTests.filter((t) => isPublishedVisible(t) && visibleSeriesIds.has(typeof t.testSeries === "object" ? t.testSeries?._id : t.testSeries)),
    [allTests, visibleSeriesIds],
  );

  const isLoading = loadingCats || loadingSeries || loadingTests;

  // Default to the first category once loaded — there's no "All" option here.
  const resolvedCat = activeCat ?? categories[0]?._id ?? null;
  const activeCategoryName = categories.find((c) => c._id === resolvedCat)?.name ?? "";

  const filtered = useMemo(() => {
    return series.filter((s) => {
      const catId = s.category?._id ?? s.category;
      if (resolvedCat && catId !== resolvedCat) return false;
      if (q && !String(s.name ?? "").toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [series, resolvedCat, q]);

  // Distinct from `filtered.length === 0`, which can also mean "search text
  // matched nothing" — this checks the category itself has zero test series
  // at all, regardless of the search box, so "Coming Soon" only shows when
  // there's genuinely nothing here yet.
  const categorySeriesCount = useMemo(
    () => series.filter((s) => (s.category?._id ?? s.category) === resolvedCat).length,
    [series, resolvedCat],
  );

  const STATS = [
    { icon: BookOpen, value: `${categories.length}`, label: "Categories" },
    { icon: FileText, value: `${series.length}`, label: "Test Series" },
    { icon: ClipboardList, value: `${visibleTests.length}`, label: "Mock Tests" },
    // Everything is free for now (no payments).
    { icon: Sparkles, value: "100%", label: "Free Access" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 items-start">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-extrabold text-gradient-primary">Exams Overview</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse exam categories and jump straight into a test series.
          </p>
        </div>
        <Card className="p-3 grid grid-cols-2 sm:grid-cols-4 gap-x-5 gap-y-3">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-center gap-2.5">
              <span className="h-9 w-9 grid place-items-center rounded-md bg-primary/10 text-primary shrink-0">
                <s.icon className="h-4 w-4" />
              </span>
              <div>
                <div className="font-display font-bold text-base leading-tight">{s.value}</div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">{s.label}</div>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {/* Phones and tablets: swipeable category rail, same as the public Exams page */}
      {isLoading ? (
        <div className="flex gap-2 overflow-hidden lg:hidden">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-36 shrink-0 rounded-full" />
          ))}
        </div>
      ) : categories.length > 0 ? (
        <div
          role="group"
          aria-label="Exam categories"
          className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden"
        >
          {categories.map((c) => {
            const active = resolvedCat === c._id;
            return (
              <button
                key={c._id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveCat(c._id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-medium transition",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card",
                )}
              >
                <CategoryGlyph name={String(c.name ?? "")} className="h-7 w-7 rounded-full" />
                {c.name}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* grid-cols-1 / minmax(0,…): without them a long exam name stretches the
          column past the screen instead of being truncated. */}
      <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-4 items-start">
        {/* Categories */}
        <Card className="hidden p-3 h-fit lg:block">
          <h3 className="font-display font-semibold mb-2 text-sm px-1">Exam Categories</h3>
          {isLoading ? (
            <div className="space-y-1.5">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-9 rounded-md" />)}
            </div>
          ) : categories.length === 0 ? (
            <p className="text-xs text-muted-foreground px-1 py-2">No categories yet.</p>
          ) : (
            categories.map((c) => {
              const count = series.filter((s) => (s.category?._id ?? s.category) === c._id).length;
              const active = resolvedCat === c._id;
              return (
                <button
                  key={c._id}
                  onClick={() => setActiveCat(c._id)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-md text-sm flex items-center justify-between mt-0.5",
                    active ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted",
                  )}
                >
                  {c.name}
                  <span className="text-xs text-muted-foreground">{count}</span>
                </button>
              );
            })
          )}
        </Card>

        {/* Test series for the selected category */}
        <Card className="p-4 sm:p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
            <h2 className="font-display font-bold text-lg">
              {filtered.length} Test Series{activeCategoryName ? ` in ${activeCategoryName}` : ""}
            </h2>
            <div className="relative md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search test series…" className="pl-9" />
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
            </div>
          ) : filtered.length === 0 ? (
            categorySeriesCount === 0 ? (
              <p className="text-lg font-display font-bold text-primary py-10 text-center animate-pulse">
                Coming Soon
              </p>
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No test series match your search.</p>
            )
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filtered.map((s) => {
                const logoUrl = seriesLogoUrl(s);
                return (
                <Link
                  key={s._id}
                  to="/dashboard/test-series/$id"
                  params={{ id: s._id }}
                  search={{
                    name: s.name,
                    category: activeCategoryName || undefined,
                    image: seriesLogo(s),
                    description: s.description || undefined,
                  }}
                  className="group block"
                >
                  <div className="rounded-lg border border-border p-3 flex items-center gap-3 hover:border-primary hover:shadow-elevate transition">
                    {logoUrl ? (
                      <img src={logoUrl} alt="" className="h-9 w-9 rounded-full object-cover shrink-0" />
                    ) : (
                      <ExamIcon name={s.name ?? "?"} />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{s.name}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {visibleTests.filter((t) => (typeof t.testSeries === "object" ? t.testSeries?._id : t.testSeries) === s._id).length} Tests
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                  </div>
                </Link>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
