import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as currentAffairsService from "@/services/currentAffairsService";
import * as categoryService from "@/services/categoryService";
import * as testSeriesService from "@/services/testSeriesService";
import * as testService from "@/services/testService";
import * as mediaService from "@/services/mediaService";
import * as typingService from "@/services/typingService";
import * as pdfService from "@/services/pdfService";
import { unwrapList } from "@/lib/api-unwrap";
import { isPublishedVisible } from "@/lib/publish";
import { useAuth } from "@/hooks/use-auth";
import { getToken, getUser } from "@/lib/auth-store";
import { ArrowRight, ChevronRight, FileText, Keyboard, Newspaper, NotebookPen } from "lucide-react";
import {
  PiExamDuotone,
  PiKeyboardDuotone,
  PiNewspaperClippingDuotone,
  PiFilePdfDuotone,
  PiBooksDuotone,
} from "react-icons/pi";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SiteShell } from "@/components/site/SiteShell";
import { ExamIcon } from "@/components/site/ExamIcon";
import { categoriesWithSeries, seriesCategoryId } from "@/lib/categories";
import { PdfCard } from "@/components/site/pdfs/PdfCard";
import {
  CurrentAffairsHomeCard,
  HomeCardRow,
  MockTestHomeCard,
  StudyMaterialSampleCard,
  TypingHomeCard,
} from "@/components/site/home/HomeCards";
import { toast } from "sonner";
import {
  ORGANIZATION_JSON_LD,
  DETAIL_STALE_MS,
  WEBSITE_JSON_LD,
  jsonLdScripts,
  prefetchPageData,
  withCanonical,
} from "@/lib/page-meta";

// Every section's data; public endpoints, no token needed. The loader fetches
// them on the server so the page arrives filled in (lib/page-meta.ts).
const HOME_QUERIES = {
  categories: queryOptions({
    queryKey: ["home-categories"],
    queryFn: () => categoryService.getCategories(),
    staleTime: DETAIL_STALE_MS,
  }),
  series: queryOptions({
    queryKey: ["home-series"],
    queryFn: () => testSeriesService.getTestSeries({ isPublished: true, isActive: true }),
    staleTime: DETAIL_STALE_MS,
  }),
  currentAffairs: queryOptions({
    queryKey: ["home-current-affairs"],
    queryFn: () =>
      currentAffairsService.getCurrentAffairs({ limit: HOME_ROW_CARDS, fields: "summary" }),
    staleTime: DETAIL_STALE_MS,
  }),
  typing: queryOptions({
    queryKey: ["home-typing-tests"],
    queryFn: () => typingService.listTypingTests({ limit: 20 }),
    staleTime: DETAIL_STALE_MS,
  }),
  pdfs: queryOptions({
    queryKey: ["home-pdfs"],
    queryFn: () => pdfService.listPdfs({}),
    staleTime: DETAIL_STALE_MS,
  }),
  freeTests: queryOptions({
    queryKey: ["home-free-tests"],
    queryFn: () => testService.getTests({ paperType: "mock", isPublished: true, isActive: true }),
    staleTime: DETAIL_STALE_MS,
  }),
};

export const Route = createFileRoute("/")({
  // Logged-in visitors go to their dashboard. The session lives in
  // localStorage, so on the server this never redirects (the page is
  // server-rendered for search engines); a fresh page load in the browser is
  // redirected by HomePage's effect instead.
  beforeLoad: () => {
    const token = getToken();
    const user = getUser();
    if (token && user) {
      throw redirect({ to: "/dashboard" });
    }
  },
  loader: ({ context: { queryClient } }) =>
    prefetchPageData(queryClient, Object.values(HOME_QUERIES)),
  head: () =>
    withCanonical("/", {
      meta: [
        { title: "Testopy — Your Journey to a Government Job Starts Here" },
        {
          name: "description",
          content:
            "Free mock tests, previous year papers, current affairs and exam alerts for SSC, Banking, Railways, UPSC and more.",
        },
        { property: "og:title", content: "Testopy — Prepare. Practice. Succeed." },
        {
          property: "og:description",
          content: "Prepare with mock tests, previous year papers, current affairs and analytics.",
        },
      ],
      scripts: jsonLdScripts([ORGANIZATION_JSON_LD, WEBSITE_JSON_LD]),
    }),
  component: HomePage,
});

const QUICK_LINKS = [
  {
    to: "/dashboard/mock-tests" as const,
    title: "Mock Tests",
    subtitle: "Test Yourself",
    icon: PiExamDuotone,
    iconClass: "from-violet-500 to-fuchsia-500 shadow-violet-500/30",
    pillClass: "bg-violet-50 text-violet-700",
  },
  {
    to: "/typing" as const,
    title: "Typing Test",
    subtitle: "Speed Practice",
    icon: PiKeyboardDuotone,
    iconClass: "from-indigo-500 to-blue-500 shadow-indigo-500/30",
    pillClass: "bg-indigo-50 text-indigo-700",
  },
  {
    to: "/current-affairs" as const,
    title: "Current Affairs",
    subtitle: "Daily Updates",
    icon: PiNewspaperClippingDuotone,
    iconClass: "from-emerald-500 to-teal-500 shadow-emerald-500/30",
    pillClass: "bg-emerald-50 text-emerald-700",
  },
  {
    to: "/pdfs" as const,
    title: "Study Material",
    subtitle: "Papers & Notes",
    icon: PiFilePdfDuotone,
    iconClass: "from-sky-500 to-cyan-500 shadow-sky-500/30",
    pillClass: "bg-sky-50 text-sky-700",
  },
  {
    to: "/dashboard/previous-year-papers" as const,
    title: "Previous Papers",
    subtitle: "PYQ Practice",
    icon: PiBooksDuotone,
    iconClass: "from-rose-500 to-orange-400 shadow-rose-500/30",
    pillClass: "bg-rose-50 text-rose-700",
  },
];

// Category names are free text ("SSC", "Civil Services Exam", …) — append
// "Exams" only if the name doesn't already read like one.
function tabLabel(name: string) {
  const trimmed = (name ?? "").trim();
  return /exams?$/i.test(trimmed) ? trimmed : `${trimmed} Exams`;
}

// Total grid cells (3 cols x 2 rows). The last card-bearing slot is always
// reserved for the "Explore all exams" cell, so at most MAX_POPULAR_SERIES - 1
// test-series cards are shown before it.
const MAX_POPULAR_SERIES = 6;

// Each home card row (Popular Exams, Latest Typing Tests, …) shows this many
// cards, then an "Explore all" card.
const HOME_ROW_CARDS = 3;

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // See beforeLoad: the server can't see the session, so redirect here.
  useEffect(() => {
    if (getToken() && getUser()) navigate({ to: "/dashboard", replace: true });
  }, [navigate]);
  const [activeCat, setActiveCat] = useState<string | null>(null);

  // Both endpoints are public — no token sent, works for anonymous visitors.
  const { data: categoriesRes } = useQuery(HOME_QUERIES.categories);
  const allCategories = [...unwrapList<any>(categoriesRes)].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  // The backend already excludes inactive categories from this endpoint, so
  // membership in this set is also how unpublished categories cascade to
  // hide their test series below, with no extra category-level flag needed.
  const activeCategoryIds = new Set(allCategories.map((c) => c._id));

  const { data: seriesRes } = useQuery(HOME_QUERIES.series);
  const series = unwrapList<any>(seriesRes)
    .filter((s) => isPublishedVisible(s) && activeCategoryIds.has(s.category?._id ?? s.category))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  // Only categories with at least one published exam get a tab.
  const categories = categoriesWithSeries(allCategories, series);

  const resolvedCat = activeCat ?? categories[0]?._id ?? null;

  const { data: caRes } = useQuery(HOME_QUERIES.currentAffairs);
  const currentAffairs = unwrapList<any>(caRes).slice(0, HOME_ROW_CARDS);

  // The API lists featured tests first; the home row wants the newest.
  const { data: typingRes } = useQuery(HOME_QUERIES.typing);
  const latestTyping = [...(typingRes?.data ?? [])]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, HOME_ROW_CARDS);

  // Default sort is newest first.
  const { data: pdfRes } = useQuery(HOME_QUERIES.pdfs);
  const latestPdfs = (pdfRes?.data ?? []).slice(0, HOME_ROW_CARDS);

  // GET /api/tests is public. Every test is free for now (no payments), so
  // none are filtered out as paid; sorted by attempts to surface the most
  // popular ones as "Popular Mock Tests".
  const { data: freeTestsRes } = useQuery(HOME_QUERIES.freeTests);
  const visibleSeriesIds = new Set(series.map((s) => s._id));
  const seriesById = new Map(series.map((s) => [s._id, s]));
  const freeTests = unwrapList<any>(freeTestsRes)
    .filter((t) => isPublishedVisible(t) && visibleSeriesIds.has(typeof t.testSeries === "object" ? t.testSeries?._id : t.testSeries))
    .sort((a, b) => (b.attemptsCount ?? 0) - (a.attemptsCount ?? 0))
    .slice(0, HOME_ROW_CARDS);

  // Checked from client-side auth state first — never calls
  // GET /api/tests/:id or POST /api/test-attempts/start before this.
  const startMockTest = (testId: string) => {
    if (!user) {
      toast.error("Login to access mock test");
      navigate({ to: "/auth", search: { mode: "login", redirect: `/test/${testId}/instructions` } as never });
      return;
    }
    navigate({ to: "/test/$testId/instructions", params: { testId } });
  };

  return (
    <SiteShell>
      {/* HERO */}
      <section className="bg-hero-radial">
        <div className="container mx-auto px-4 lg:px-6 pt-16 md:pt-20 pb-12 flex flex-col items-center text-center">
          <p className="text-xs md:text-sm font-semibold uppercase tracking-[0.25em] text-muted-foreground">
            Govt Exam Preparation
          </p>
          <h1 className="mt-5 font-display text-4xl md:text-6xl lg:text-7xl font-extrabold leading-[1.05] tracking-tight text-foreground">
            Your Journey to a <br />
            <span className="text-gradient-primary">Government Job</span> Starts Here
          </h1>
          <p className="mt-6 font-display text-xl md:text-2xl font-bold">
            Prepare. <span className="text-muted-foreground">Practice.</span>{" "}
            <span className="text-primary">Succeed.</span>
          </p>
          <p className="mt-4 text-base md:text-lg text-muted-foreground max-w-2xl">
            Free mock tests, previous year papers, study material, current affairs and everything
            you need to crack government exams with confidence.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" className="rounded-full px-7" asChild>
              <Link to="/dashboard/mock-tests">
                Start Free Mock Test <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="rounded-full px-7" asChild>
              <Link to="/exams">
                Explore Exams <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Quick links */}
        <div className="container mx-auto px-4 lg:px-6 pt-6 pb-14">
          <div className="relative max-w-6xl mx-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 rounded-3xl border border-border bg-card/60 backdrop-blur p-4 md:p-5 shadow-elevate">
              {QUICK_LINKS.map(({ to, title, subtitle, icon: Icon, iconClass, pillClass }) => (
                <Link key={title} to={to} className="group">
                  <Card className="h-full p-5 flex flex-col items-center text-center gap-3 hover:-translate-y-1 hover:shadow-elevate hover:border-primary/40 transition duration-300">
                    <span
                      className={`relative h-14 w-14 grid place-items-center rounded-2xl text-white bg-linear-to-br shadow-lg ring-4 ring-white/60 transition duration-300 group-hover:scale-110 group-hover:-rotate-6 ${iconClass}`}
                    >
                      <span className="absolute inset-0 rounded-2xl bg-linear-to-b from-white/25 to-transparent" />
                      <Icon className="relative h-7 w-7" />
                    </span>
                    <div className="font-display font-semibold text-sm sm:text-base">{title}</div>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full ${pillClass}`}>
                      {subtitle}
                    </span>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ALL EXAMS */}
      <section className="container mx-auto px-4 lg:px-6 py-14">
        <div className="mb-6">
          <h2 className="text-2xl md:text-3xl font-display font-bold">All Exams</h2>
        </div>
        {categories.length === 0 ? (
          <div className="flex items-center justify-between gap-3">
            <Card className="p-6 text-sm text-muted-foreground flex-1">No exam categories yet.</Card>
            <Button className="shrink-0 rounded-full px-5" asChild>
              <Link to="/exams">
                View All Exams <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </div>
        ) : (
          <Tabs value={resolvedCat ?? undefined} onValueChange={setActiveCat} className="w-full">
            <CategoryPillRow
              categories={categories}
              popularIds={new Set(series.filter((s) => s.isPopular).map((s) => seriesCategoryId(s)))}
            />
            {categories.map((c) => {
              const realList = series.filter((s) => (s.category?._id ?? s.category) === c._id);
              // Reserve the last grid cell for "Explore all exams" — it always follows
              // immediately after the last card, whichever cell that happens to be.
              const list = realList.slice(0, MAX_POPULAR_SERIES - 1);
              return (
                <TabsContent key={c._id} value={c._id} className="m-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {list.length === 0 && (
                      <Card className="p-6 col-span-full text-sm text-muted-foreground">
                        No exams in this category yet.
                      </Card>
                    )}
                    {list.map((s) => {
                      const logoUrl = s.image ? mediaService.resolveMediaUrl(s.image) : undefined;
                      return (
                        <Link
                          key={s._id}
                          to="/exams/$id"
                          params={{ id: s._id }}
                          search={{
                            name: s.name,
                            category: c.name,
                            image: s.image || undefined,
                            description: s.description || undefined,
                          }}
                          className="group"
                        >
                          <Card className="p-3.5 flex items-center gap-3 hover:border-primary hover:shadow-elevate transition">
                            {logoUrl ? (
                              <img src={logoUrl} alt="" className="h-9 w-9 rounded-full object-cover shrink-0" />
                            ) : (
                              <ExamIcon name={s.name ?? "?"} />
                            )}
                            <span className="font-medium flex-1 min-w-0 truncate">{s.name}</span>
                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                          </Card>
                        </Link>
                      );
                    })}
                    <Link
                      to="/exams"
                      className="group"
                    >
                      <Card className="p-3.5 h-full flex items-center justify-center gap-2 border-dashed border-primary/40 bg-primary/5 text-primary font-medium hover:bg-primary/10 transition">
                        Explore all exams <ArrowRight className="h-4 w-4" />
                      </Card>
                    </Link>
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        )}
      </section>

      {/* POPULAR MOCK TESTS */}
      {freeTests.length > 0 && (
        <HomeCardRow
          title="Popular Mock Tests"
          explore={{
            to: "/dashboard/mock-tests",
            title: "Explore all mock tests",
            subtitle: "Full-length tests for every exam",
            icon: NotebookPen,
          }}
        >
          {freeTests.map((t) => (
            <MockTestHomeCard
              key={t._id}
              test={t}
              exam={seriesById.get(
                typeof t.testSeries === "object" ? t.testSeries?._id : t.testSeries,
              )}
              onStart={() => startMockTest(t._id)}
            />
          ))}
        </HomeCardRow>
      )}

      {/* LATEST TYPING TESTS */}
      {latestTyping.length > 0 && (
        <HomeCardRow
          title="Latest Typing Tests"
          explore={{
            to: "/typing",
            title: "Explore all typing tests",
            subtitle: "English, Hindi and Bengali passages",
            icon: Keyboard,
          }}
        >
          {latestTyping.map((t) => (
            <TypingHomeCard key={t._id} test={t} />
          ))}
        </HomeCardRow>
      )}

      {/* STUDY MATERIAL (PDFs) — a sample card stands in until PDFs are uploaded */}
      <HomeCardRow
        title="Study Material"
        explore={{
          to: "/pdfs",
          title: "Explore all study material",
          subtitle: "Question papers, notes and study material",
          icon: FileText,
        }}
      >
        {latestPdfs.length > 0 ? (
          latestPdfs.map((pdf) => <PdfCard key={pdf._id} pdf={pdf} />)
        ) : (
          <StudyMaterialSampleCard />
        )}
      </HomeCardRow>

      {/* CURRENT AFFAIRS */}
      {currentAffairs.length > 0 && (
        <HomeCardRow
          title="Current Affairs"
          explore={{
            to: "/current-affairs",
            title: "Explore all current affairs",
            subtitle: "Daily news for exam preparation",
            icon: Newspaper,
          }}
        >
          {currentAffairs.map((a) => (
            <CurrentAffairsHomeCard key={a._id} article={a} />
          ))}
        </HomeCardRow>
      )}
    </SiteShell>
  );
}

const PILL_CLASS =
  "shrink-0 rounded-full border border-border bg-background px-4 py-2 text-sm";

/**
 * One-line category pills. Shows as many as fit next to the "View All Exams"
 * button and drops the rest, so the button always sits right after the last pill.
 */
function CategoryPillRow({
  categories,
  popularIds,
}: {
  categories: { _id: string; name: string }[];
  popularIds: Set<string | undefined>;
}) {
  const [count, setCount] = useState(categories.length);
  // When not everything fits, keep categories holding popular exams first
  // (stable, so ties keep their usual order); display order stays unchanged.
  const ranked = [...categories].sort(
    (a, b) => Number(popularIds.has(b._id)) - Number(popularIds.has(a._id)),
  );
  const kept = new Set(ranked.slice(0, count).map((c) => c._id));
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLAnchorElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const btn = btnRef.current;
    const measure = measureRef.current;
    if (!wrap || !btn || !measure) return;
    const compute = () => {
      measure.style.right = `${btn.offsetWidth + 12}px`;
      const items = Array.from(measure.children) as HTMLElement[];
      if (items.length === 0) return;
      const top = items[0].offsetTop;
      const fit = items.filter((el) => el.offsetTop === top).length;
      setCount(Math.max(1, fit));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [categories, popularIds]);

  return (
    <div ref={wrapRef} className="relative flex items-center gap-3 mb-6">
      <TabsList className="bg-transparent p-0 h-auto flex flex-nowrap gap-2 justify-start">
        {categories.filter((c) => kept.has(c._id)).map((c) => (
          <TabsTrigger
            key={c._id}
            value={c._id}
            className={`${PILL_CLASS} data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:border-primary`}
          >
            {tabLabel(c.name)}
          </TabsTrigger>
        ))}
      </TabsList>
      <Button className="shrink-0 rounded-full px-5" asChild>
        <Link ref={btnRef} to="/exams">
          View All Exams <ArrowRight className="ml-1 h-4 w-4" />
        </Link>
      </Button>
      {/* Invisible duplicate used only to measure how many pills fit on one line */}
      <div
        ref={measureRef}
        aria-hidden
        className="pointer-events-none invisible absolute left-0 top-0 flex h-[2.4rem] flex-wrap gap-2 overflow-hidden"
      >
        {ranked.map((c) => (
          <span key={c._id} className={`${PILL_CLASS} inline-flex whitespace-nowrap font-medium`}>
            {tabLabel(c.name)}
          </span>
        ))}
      </div>
    </div>
  );
}
