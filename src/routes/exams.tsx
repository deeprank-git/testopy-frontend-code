import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState, useEffect } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Layers,
  NotebookPen,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ExamIcon } from "@/components/site/ExamIcon";
import { SmartImage } from "@/components/brand/SmartImage";
import { CategoryGlyph, categoryVisual } from "@/components/brand/category-visuals";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import * as categoryService from "@/services/categoryService";
import * as testSeriesService from "@/services/testSeriesService";
import * as testService from "@/services/testService";
import * as mediaService from "@/services/mediaService";
import { unwrapList } from "@/lib/api-unwrap";
import { cn } from "@/lib/utils";
import { isPublishedVisible } from "@/lib/publish";
import { categoriesWithSeries, seriesCategoryId, testSeriesIdOf } from "@/lib/categories";
import { DETAIL_STALE_MS, prefetchPageData, withCanonical } from "@/lib/page-meta";

// Loaded by the route loader too, so the server sends the page filled in
// (lib/page-meta.ts).
const EXAMS_QUERIES = {
  categories: queryOptions({
    queryKey: ["exams-categories"],
    queryFn: () => categoryService.getCategories(),
    staleTime: DETAIL_STALE_MS,
  }),
  series: queryOptions({
    queryKey: ["exams-series"],
    queryFn: () =>
      testSeriesService.getTestSeries({ isPublished: true, isActive: true, fields: "summary" }),
    staleTime: DETAIL_STALE_MS,
  }),
  tests: queryOptions({
    queryKey: ["exams-tests"],
    queryFn: () => testService.getTests({ isPublished: true, isActive: true }),
    staleTime: DETAIL_STALE_MS,
  }),
};

export const Route = createFileRoute("/exams")({
  // `q` is optional so plain <Link to="/exams"> works without a search object.
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    q: typeof search.q === "string" ? search.q : undefined,
  }),
  loader: ({ context: { queryClient } }) =>
    prefetchPageData(queryClient, Object.values(EXAMS_QUERIES)),
  head: () =>
    withCanonical("/exams", {
      meta: [
        { title: "All Government Exams — Testopy" },
        {
          name: "description",
          content:
            "Browse government exams across SSC, Banking, Railways, UPSC and more — free mock tests, previous year papers and exam details.",
        },
        { property: "og:title", content: "All Government Exams — Testopy" },
        {
          property: "og:description",
          content: "Find the right exam, syllabus and free mock tests.",
        },
      ],
    }),
  component: ExamsPage,
});

// Exams render in batches: a category can hold 500+ exams.
const BATCH = 48;

type Series = {
  _id: string;
  name?: string;
  image?: string;
  description?: string;
  isPopular?: boolean;
  isPublished?: boolean;
  isActive?: boolean;
  category?: { _id?: string; name?: string } | string;
};

function ExamsPage() {
  const { q: searchQ } = Route.useSearch();
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [q, setQ] = useState(searchQ ?? "");
  const [scopeAll, setScopeAll] = useState(true);
  const [shown, setShown] = useState(BATCH);
  const debouncedQ = useDebouncedValue(q.trim().toLowerCase(), 150);
  const { hash } = useLocation();
  const appliedHash = useRef<string | null>(null);
  const listTop = useRef<HTMLDivElement>(null);

  useEffect(() => setQ(searchQ ?? ""), [searchQ]);

  const { data: categoriesRes, isLoading: loadingCats } = useQuery(EXAMS_QUERIES.categories);
  const allCategories = useMemo(
    () => [...unwrapList<any>(categoriesRes)].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [categoriesRes],
  );
  // The backend already excludes inactive categories from this endpoint, so
  // membership in this set is also how unpublished categories cascade to
  // hide their test series/tests below, with no extra category-level flag needed.
  const activeCategoryIds = useMemo(
    () => new Set(allCategories.map((c) => c._id)),
    [allCategories],
  );

  const { data: seriesRes, isLoading: loadingSeries } = useQuery(EXAMS_QUERIES.series);
  const series = useMemo(
    () =>
      unwrapList<Series & { order?: number }>(seriesRes)
        .filter((s) => isPublishedVisible(s) && activeCategoryIds.has(seriesCategoryId(s)))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    [seriesRes, activeCategoryIds],
  );
  // Only categories with at least one published exam are listed.
  const categories = useMemo(
    () => categoriesWithSeries(allCategories, series),
    [allCategories, series],
  );

  const { data: testsRes, isLoading: loadingTests } = useQuery(EXAMS_QUERIES.tests);
  const visibleSeriesIds = useMemo(() => new Set(series.map((s) => s._id)), [series]);
  // Test count per exam, counted once (not per card).
  const testCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of unwrapList<any>(testsRes)) {
      const id = testSeriesIdOf(t);
      if (!id || !isPublishedVisible(t) || !visibleSeriesIds.has(id)) continue;
      m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [testsRes, visibleSeriesIds]);
  const totalTests = useMemo(
    () => [...testCounts.values()].reduce((a, b) => a + b, 0),
    [testCounts],
  );

  const countsByCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of series) {
      const id = seriesCategoryId(s);
      if (id) m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [series]);

  const isLoading = loadingCats || loadingSeries || loadingTests;

  // #<slug> or #<part of a name> (e.g. /exams#ssc-exams, /exams#Banking) opens that category.
  useEffect(() => {
    if (!hash || categories.length === 0 || appliedHash.current === hash) return;
    appliedHash.current = hash;
    const term = decodeURIComponent(hash.replace(/^#/, "")).toLowerCase();
    const matched =
      categories.find((c) => (c.slug ?? "").toLowerCase() === term) ??
      categories.find((c) => (c.name as string).toLowerCase().includes(term));
    if (matched) {
      setActiveCat(matched._id);
      setScopeAll(false);
    }
  }, [hash, categories]);

  // Default to the first category once loaded — there's no "All" option here,
  // same as the equivalent logged-in Overview page.
  const resolvedCat = activeCat ?? categories[0]?._id ?? null;
  const activeCategory = categories.find((c) => c._id === resolvedCat);
  const activeCategoryName = activeCategory?.name ?? "";
  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c._id, c.name as string])),
    [categories],
  );

  // Searching looks across every category unless narrowed to the open one.
  const searching = debouncedQ.length > 0;
  const filtered = useMemo(() => {
    return series.filter((s) => {
      if (!(searching && scopeAll) && resolvedCat && seriesCategoryId(s) !== resolvedCat)
        return false;
      if (
        searching &&
        !String(s.name ?? "")
          .toLowerCase()
          .includes(debouncedQ)
      )
        return false;
      return true;
    });
  }, [series, resolvedCat, debouncedQ, searching, scopeAll]);

  // Popular exams, then those with tests, lead the list as feature cards.
  const featured = useMemo(
    () =>
      searching
        ? []
        : filtered
            .filter((s) => s.isPopular || (testCounts.get(s._id) ?? 0) > 0)
            .sort(
              (a, b) =>
                Number(!!b.isPopular) - Number(!!a.isPopular) ||
                (testCounts.get(b._id) ?? 0) - (testCounts.get(a._id) ?? 0),
            )
            .slice(0, 3),
    [filtered, searching, testCounts],
  );
  const featuredIds = new Set(featured.map((s) => s._id));
  const rest = filtered.filter((s) => !featuredIds.has(s._id));
  // Search results: exams with practice tests, then popular ones, first.
  if (searching) {
    rest.sort(
      (a, b) =>
        (testCounts.get(b._id) ?? 0) - (testCounts.get(a._id) ?? 0) ||
        Number(!!b.isPopular) - Number(!!a.isPopular),
    );
  }

  useEffect(() => setShown(BATCH), [resolvedCat, debouncedQ, scopeAll]);

  const pickCategory = (id: string) => {
    setActiveCat(id);
    setScopeAll(false);
    if (window.innerWidth < 1024)
      listTop.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const STATS = [
    { value: categories.length, label: "Categories" },
    { value: series.length, label: "Exams" },
    { value: totalTests, label: "Mock tests" },
  ];

  const tone = activeCategory ? categoryVisual(activeCategory.name).tone : null;

  return (
    <SiteShell>
      {/* Header */}
      <section className="relative overflow-hidden border-b border-border">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-hero-radial" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-grid opacity-50 mask-fade-radial"
        />
        <div className="relative container mx-auto px-4 pb-10 pt-6 lg:px-6 lg:pb-14">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Exams" }]} />
          <div className="mt-8 grid items-end gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <div className="eyebrow text-primary">Exam discovery</div>
              <h1 className="type-display-lg mt-3">
                Every government exam, <span className="text-gradient-primary">organised.</span>
              </h1>
              <p className="mt-4 max-w-xl text-muted-foreground md:text-lg">
                Pick a category, find your exam and open its syllabus, dates and free practice
                tests.
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-3">
              {STATS.map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl border border-border bg-card/80 p-4 backdrop-blur"
                >
                  <dd className="font-display text-2xl font-extrabold tabular md:text-3xl">
                    {isLoading ? "—" : s.value.toLocaleString("en-IN")}
                  </dd>
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mt-8 max-w-2xl">
            <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search 1,500+ exams — e.g. SSC CGL, IBPS PO, RRB NTPC"
              aria-label="Search exams"
              className="h-14 w-full rounded-2xl border border-border bg-card pl-13 pr-12 text-base shadow-card outline-none transition placeholder:text-muted-foreground focus:border-primary/50 focus:ring-4 focus:ring-primary/10"
              style={{ paddingLeft: "3.25rem" }}
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div ref={listTop} className="container mx-auto scroll-mt-20 px-4 pb-16 pt-8 lg:px-6">
        {/* Mobile category rail */}
        <div className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 lg:hidden">
          {categories.map((c) => {
            const active = resolvedCat === c._id && !(searching && scopeAll);
            return (
              <button
                key={c._id}
                onClick={() => pickCategory(c._id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3.5 text-sm font-medium transition",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card",
                )}
              >
                <CategoryGlyph name={c.name} className="h-7 w-7 rounded-full" />
                {c.name}
              </button>
            );
          })}
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[280px_1fr]">
          {/* Category sidebar */}
          <aside className="sticky top-24 hidden max-h-[calc(100vh-7rem)] overflow-y-auto rounded-3xl border border-border bg-card p-3 lg:block">
            <div className="eyebrow px-3 pb-2 pt-2 text-muted-foreground">Categories</div>
            {isLoading && categories.length === 0 ? (
              <div className="space-y-1.5 p-1">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="h-11 rounded-xl" />
                ))}
              </div>
            ) : (
              <nav className="space-y-0.5">
                {categories.map((c) => {
                  const active = resolvedCat === c._id && !(searching && scopeAll);
                  return (
                    <button
                      key={c._id}
                      onClick={() => pickCategory(c._id)}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "group flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left text-sm transition",
                        active
                          ? "bg-primary-soft font-semibold text-foreground"
                          : "text-foreground/75 hover:bg-muted",
                      )}
                    >
                      <CategoryGlyph name={c.name} className="h-8 w-8 rounded-lg" />
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] tabular",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {countsByCat.get(c._id) ?? 0}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}
          </aside>

          <div className="min-w-0">
            {/* Context header */}
            {searching ? (
              <div className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Search results</div>
                  <h2 className="font-display text-xl font-bold">
                    {filtered.length} {filtered.length === 1 ? "exam" : "exams"} match “{q.trim()}”
                  </h2>
                </div>
                {activeCategory && (
                  <div className="inline-flex rounded-full border border-border bg-muted p-1 text-sm">
                    <button
                      onClick={() => setScopeAll(true)}
                      className={cn(
                        "rounded-full px-3 py-1",
                        scopeAll && "bg-card font-medium shadow-card",
                      )}
                    >
                      All categories
                    </button>
                    <button
                      onClick={() => setScopeAll(false)}
                      className={cn(
                        "max-w-48 truncate rounded-full px-3 py-1",
                        !scopeAll && "bg-card font-medium shadow-card",
                      )}
                    >
                      In {activeCategoryName}
                    </button>
                  </div>
                )}
              </div>
            ) : activeCategory && tone ? (
              <div
                className={cn(
                  "relative overflow-hidden rounded-3xl border border-border p-6 md:p-8",
                  tone.soft,
                  "dark:bg-card",
                )}
              >
                <div
                  aria-hidden
                  className="absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-30 blur-3xl"
                  style={{ background: tone.hex }}
                />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                  <CategoryGlyph name={activeCategory.name} className="h-16 w-16 rounded-2xl" />
                  <div className="flex-1">
                    <h2 className="type-display-md">{activeCategory.name}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {filtered.length.toLocaleString("en-IN")} exams
                      {(() => {
                        const n = filtered.reduce((a, s) => a + (testCounts.get(s._id) ?? 0), 0);
                        return n > 0 ? ` · ${n} mock ${n === 1 ? "test" : "tests"}` : "";
                      })()}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {isLoading && series.length === 0 ? (
              <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 9 }).map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-2xl" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="mt-6 grid place-items-center rounded-3xl border border-dashed border-border bg-card px-6 py-16 text-center">
                <Search className="h-8 w-8 text-muted-foreground/50" />
                <p className="mt-3 font-display text-lg font-semibold">
                  {series.length === 0 ? "No exams available yet." : "No exams match your search."}
                </p>
                {searching && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try a shorter name, like “CGL” or “PO”.
                  </p>
                )}
              </div>
            ) : (
              <>
                {featured.length > 0 && (
                  <div className="mt-6">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                      <Sparkles className="h-4 w-4 text-brand-amber" /> Start with these
                    </div>
                    <div className="grid gap-3 md:grid-cols-3">
                      {featured.map((s) => (
                        <FeaturedExamCard
                          key={s._id}
                          s={s}
                          categoryName={
                            catNameById.get(seriesCategoryId(s) ?? "") ?? activeCategoryName
                          }
                          tests={testCounts.get(s._id) ?? 0}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {rest.length > 0 && (
                  <div className="mt-6">
                    {featured.length > 0 && (
                      <div className="mb-3 text-sm font-semibold">All exams</div>
                    )}
                    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                      {rest.slice(0, shown).map((s) => (
                        <ExamRow
                          key={s._id}
                          s={s}
                          categoryName={
                            catNameById.get(seriesCategoryId(s) ?? "") ?? activeCategoryName
                          }
                          tests={testCounts.get(s._id) ?? 0}
                          showCategory={searching && scopeAll}
                        />
                      ))}
                    </div>
                    {rest.length > shown && (
                      <div className="mt-6 flex flex-col items-center gap-2">
                        <Button
                          variant="outline"
                          className="rounded-full px-6"
                          onClick={() => setShown((n) => n + BATCH)}
                        >
                          Show more <ChevronDown className="ml-1 h-4 w-4" />
                        </Button>
                        <span className="text-xs text-muted-foreground">
                          Showing {Math.min(shown, rest.length)} of {rest.length}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </SiteShell>
  );
}

function examLink(s: Series, categoryName: string) {
  return {
    to: "/exams/$id" as const,
    params: { id: s._id },
    search: {
      name: s.name,
      category: categoryName || undefined,
      image: s.image || undefined,
      description: s.description || undefined,
    },
  };
}

function ExamLogo({ s, className }: { s: Series; className?: string }) {
  return (
    <SmartImage
      src={s.image ? mediaService.resolveMediaUrl(s.image) : null}
      alt=""
      fit="contain"
      className={cn("shrink-0 rounded-xl bg-white ring-1 ring-border", className)}
      imgClassName="p-1"
      fallback={<ExamIcon name={s.name ?? "?"} className="h-full w-full rounded-xl" />}
    />
  );
}

function FeaturedExamCard({
  s,
  categoryName,
  tests,
}: {
  s: Series;
  categoryName: string;
  tests: number;
}) {
  return (
    <Link
      {...examLink(s, categoryName)}
      className="group relative flex flex-col rounded-2xl border border-border bg-card p-5 lift"
    >
      <div className="flex items-start justify-between">
        <ExamLogo s={s} className="h-14 w-14" />
        <ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>
      <h3 className="mt-4 font-display font-bold leading-snug line-clamp-2">{s.name}</h3>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
        {s.isPopular && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-amber/15 px-2 py-0.5 text-[#b86e00]">
            <Star className="h-3 w-3 fill-current" /> Popular
          </span>
        )}
        {tests > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-green/12 px-2 py-0.5 text-[#0f8f5c]">
            <NotebookPen className="h-3 w-3" /> {tests} mock {tests === 1 ? "test" : "tests"}
          </span>
        )}
      </div>
    </Link>
  );
}

function ExamRow({
  s,
  categoryName,
  tests,
  showCategory,
}: {
  s: Series;
  categoryName: string;
  tests: number;
  showCategory: boolean;
}) {
  return (
    <Link
      {...examLink(s, categoryName)}
      className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition hover:border-primary/40 hover:shadow-elevate"
    >
      <ExamLogo s={s} className="h-11 w-11" />
      <div className="min-w-0 flex-1">
        <div className="truncate font-medium group-hover:text-primary">{s.name}</div>
        <div className="mt-0.5 flex items-center gap-2 truncate text-xs text-muted-foreground">
          {showCategory && (
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3 w-3" />
              {categoryName}
            </span>
          )}
          {tests > 0 ? (
            <span className="font-medium text-[#0f8f5c]">
              {tests} mock {tests === 1 ? "test" : "tests"}
            </span>
          ) : (
            !showCategory && <span>Syllabus &amp; dates</span>
          )}
        </div>
      </div>
      {s.isPopular && (
        <Star className="h-4 w-4 shrink-0 fill-brand-amber text-brand-amber" aria-label="Popular" />
      )}
    </Link>
  );
}
