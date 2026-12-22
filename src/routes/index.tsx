import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import * as currentAffairsService from "@/services/currentAffairsService";
import * as categoryService from "@/services/categoryService";
import * as testSeriesService from "@/services/testSeriesService";
import * as testService from "@/services/testService";
import * as typingService from "@/services/typingService";
import * as studyMaterialService from "@/services/studyMaterialService";
import { getSiteStats } from "@/services/statsService";
import { unwrapList } from "@/lib/api-unwrap";
import { isPublishedVisible } from "@/lib/publish";
import { useAuth } from "@/hooks/use-auth";
import { getToken, getUser } from "@/lib/auth-store";
import { SiteShell } from "@/components/site/SiteShell";
import { categoriesWithSeries, seriesCategoryId, testSeriesIdOf } from "@/lib/categories";
import { HomeHero } from "@/components/site/home/HomeHero";
import { HomeFaqs } from "@/components/site/home/HomeFaqs";
import { HomeTestimonials } from "@/components/site/home/HomeTestimonials";
import { prefetchSiteContent, useSiteContent } from "@/lib/cms/query";
import { HOME_SECTIONS, homeCardImages, homeSections } from "@/lib/cms/sections/home";
import { cmsImageUrl } from "@/lib/cms/image-url";
import {
  CurrentAffairsHomeCard,
  ExamDirectory,
  HomeCardRow,
  HomeSection,
  StudyMaterialSampleCard,
  TestHomeCard,
  TypingHomeCard,
  type ExamCategoryTab,
  type HomeTestCardData,
} from "@/components/site/home/HomeCards";
import { StudyMaterialCard } from "@/components/site/study-material/StudyMaterialCard";
import { summariseTestsByExam } from "@/lib/exam-tests";
import {
  assignExamImages,
  assignTypingImages,
  cardImageSet,
  examImageGroup,
} from "@/lib/card-images";
import { FileText, Keyboard, Newspaper, NotebookPen, ScrollText } from "lucide-react";
import type { PdfListResponse } from "@/lib/study-material";
import { toast } from "sonner";
import {
  ORGANIZATION_JSON_LD,
  DETAIL_STALE_MS,
  WEBSITE_JSON_LD,
  jsonLdScripts,
  prefetchPageData,
  withCanonical,
} from "@/lib/page-meta";
import { loadSiteSeo, seoMeta } from "@/lib/site-seo";
import { seriesLogo } from "@/lib/series-logo";

const HOME_ARTICLES = 3;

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
    queryFn: () =>
      testSeriesService.getTestSeries({ isPublished: true, isActive: true, fields: "summary" }),
    staleTime: DETAIL_STALE_MS,
  }),
  currentAffairs: queryOptions({
    queryKey: ["home-current-affairs"],
    queryFn: () =>
      currentAffairsService.getCurrentAffairs({ limit: HOME_ARTICLES, fields: "summary" }),
    staleTime: DETAIL_STALE_MS,
  }),
  typing: queryOptions({
    queryKey: ["home-typing-tests"],
    queryFn: () => typingService.listTypingTests({ limit: 50 }),
    staleTime: DETAIL_STALE_MS,
  }),
  pdfs: queryOptions({
    queryKey: ["home-pdfs"],
    queryFn: () => studyMaterialService.listPdfs({}),
    staleTime: DETAIL_STALE_MS,
  }),
  // Same key as useSiteStats(), so other pages reuse it.
  stats: queryOptions({
    queryKey: ["site-stats"],
    queryFn: getSiteStats,
    staleTime: 5 * 60 * 1000,
  }),
  // Every published test (mock tests and previous-year papers; a few dozen
  // records) — drives exam test counts, popular mock tests and papers.
  tests: queryOptions({
    queryKey: ["home-tests"],
    queryFn: () => testService.getTests({ isPublished: true, isActive: true }),
    staleTime: DETAIL_STALE_MS,
  }),
};

// Each card row shows this many cards, then an "Explore all" card.
const HOME_ROW_CARDS = 3;
// Exam grid: 3 columns x 2 rows, the last cell being "Explore all exams".
const EXAMS_PER_CATEGORY = 5;

// Category names are free text ("SSC", "Civil Services Exam", …) — append
// "Exams" only if the name doesn't already read like one.
function tabLabel(name: string) {
  const trimmed = (name ?? "").trim();
  return /exams?$/i.test(trimmed) ? trimmed : `${trimmed} Exams`;
}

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
  // Returns the site title and description from the admin SEO page. The CMS
  // text is prefetched too, so the server sends the edited copy.
  loader: async ({ context: { queryClient } }) => {
    const [seo] = await Promise.all([
      loadSiteSeo(queryClient),
      prefetchPageData(queryClient, Object.values(HOME_QUERIES)),
      prefetchSiteContent(queryClient, HOME_SECTIONS),
    ]);
    return seo;
  },
  head: ({ loaderData }) =>
    withCanonical("/", {
      meta: seoMeta(loaderData, {
        title: "Testopy - Your Journey to a Government Job Starts Here",
        description:
          "Free mock tests, previous year papers, current affairs and exam alerts for SSC, Banking, Railways, UPSC and more.",
        og: {
          title: "Testopy - Prepare. Practice. Succeed.",
          description:
            "Prepare with mock tests, previous year papers, current affairs and analytics.",
        },
      }),
      scripts: jsonLdScripts([ORGANIZATION_JSON_LD, WEBSITE_JSON_LD]),
    }),
  component: HomePage,
});

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  // Section titles and "Explore all" cards (admin CMS, "home.sections").
  const t = useSiteContent(homeSections);
  const cardImages = useSiteContent(homeCardImages);

  // See beforeLoad: the server can't see the session, so redirect here.
  useEffect(() => {
    if (getToken() && getUser()) navigate({ to: "/dashboard", replace: true });
  }, [navigate]);

  const { data: stats } = useQuery(HOME_QUERIES.stats);
  // All public endpoints — no token sent, works for anonymous visitors.
  const { data: categoriesRes } = useQuery(HOME_QUERIES.categories);
  const { data: seriesRes } = useQuery(HOME_QUERIES.series);
  const { data: caRes } = useQuery(HOME_QUERIES.currentAffairs);
  const { data: typingRes } = useQuery(HOME_QUERIES.typing);
  const { data: pdfRes } = useQuery(HOME_QUERIES.pdfs);
  const { data: testsRes } = useQuery(HOME_QUERIES.tests);

  const { series, categories, categoryNameById } = useMemo(() => {
    const allCategories = [...unwrapList<any>(categoriesRes)].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0),
    );
    // The backend already excludes inactive categories from this endpoint, so
    // membership in this set is also how unpublished categories cascade to
    // hide their test series below, with no extra category-level flag needed.
    const activeCategoryIds = new Set(allCategories.map((c) => c._id));
    const series = unwrapList<any>(seriesRes)
      .filter((s) => isPublishedVisible(s) && activeCategoryIds.has(seriesCategoryId(s)))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return {
      series,
      // Only categories with at least one published exam get a pill.
      categories: categoriesWithSeries(allCategories, series),
      categoryNameById: new Map(allCategories.map((c) => [c._id, c.name as string])),
    };
  }, [categoriesRes, seriesRes]);

  // Tests, each paired with its (published) exam. A published test with no
  // questions attached yet can't be taken, so it isn't offered on the homepage.
  const seriesById = new Map(series.map((s) => [s._id, s]));
  const tests: HomeTestCardData[] = unwrapList<any>(testsRes)
    .filter(
      (t) =>
        isPublishedVisible(t) && seriesById.has(testSeriesIdOf(t)) && (t.totalQuestions ?? 0) > 0,
    )
    .map((t) => {
      const s = seriesById.get(testSeriesIdOf(t));
      return {
        ...t,
        exam: {
          _id: s._id,
          name: s.name,
          image: seriesLogo(s),
          categoryName: categoryNameById.get(seriesCategoryId(s) ?? ""),
        },
      };
    });
  const testSummary = summariseTestsByExam(tests, (t) => t.exam?._id);
  const byAttempts = (a: HomeTestCardData, b: HomeTestCardData) =>
    (b.attemptsCount ?? 0) - (a.attemptsCount ?? 0);
  const mockTests = tests.filter((t) => t.paperType !== "previous_year");
  const papers = tests.filter((t) => t.paperType === "previous_year");
  // "Popular" = real attempt counts.
  const popularMocks = [...mockTests].sort(byAttempts).slice(0, HOME_ROW_CARDS);
  const popularPapers = [...papers].sort(byAttempts).slice(0, HOME_ROW_CARDS);

  // All Exams: per category, exams flagged popular by admins first, then those
  // with tests to take, then the admin-defined order.
  const examTabs: ExamCategoryTab[] = categories.map((c) => {
    const exams = series
      .filter((s) => seriesCategoryId(s) === c._id)
      .map((s, i) => ({ s, i, t: testSummary.get(s._id) }))
      .sort(
        (a, b) =>
          Number(!!b.s.isPopular) - Number(!!a.s.isPopular) ||
          (b.t ? b.t.mock + b.t.pyp : 0) - (a.t ? a.t.mock + a.t.pyp : 0) ||
          a.i - b.i,
      )
      .slice(0, EXAMS_PER_CATEGORY)
      .map(({ s, t }) => ({
        _id: s._id,
        name: s.name,
        image: seriesLogo(s),
        description: s.description,
        summary: t,
      }));
    return { _id: c._id, name: c.name, label: tabLabel(c.name), exams };
  });

  // Banner photos: by exam category for tests, by language for typing. The
  // photo sets are admin CMS "home.cardImages".
  const bannerSet = cardImageSet(cardImages.items, cmsImageUrl);
  const mockBanners = assignExamImages(
    popularMocks,
    (t) => examImageGroup(t.exam?.categoryName, t.exam?.name),
    bannerSet,
  );

  const currentAffairs = unwrapList<any>(caRes).slice(0, HOME_ROW_CARDS);
  // The API lists featured typing tests first; this row wants the newest.
  const latestTyping = [...(typingRes?.data ?? [])]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, HOME_ROW_CARDS);
  const typingBanners = assignTypingImages(latestTyping, bannerSet);
  const typingTotal = typingRes?.total ?? typingRes?.data?.length ?? 0;
  // Default sort is newest first.
  const pdfList = pdfRes as PdfListResponse | undefined;
  const latestPdfs = (pdfList?.data ?? []).slice(0, HOME_ROW_CARDS);

  const plural = (n: number, one: string, many: string) =>
    `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

  // Checked from client-side auth state first — never calls
  // GET /api/tests/:id or POST /api/test-attempts/start before this.
  const startMockTest = (testId: string) => {
    if (!user) {
      toast.error("Login to access mock test");
      navigate({
        to: "/auth",
        search: { mode: "login", redirect: `/test/${testId}/instructions` } as never,
      });
      return;
    }
    navigate({ to: "/test/$testId/instructions", params: { testId } });
  };

  return (
    <SiteShell>
      <HomeHero />

      {examTabs.length > 0 && (
        <HomeSection title={t.examsTitle} description={t.examsSubtitle} className="pt-4">
          <ExamDirectory
            tabs={examTabs}
            totalExams={stats?.exams ?? series.length}
            viewAllLabel={t.examsViewAll}
            exploreAllLabel={t.examsExploreAll}
          />
        </HomeSection>
      )}

      {popularMocks.length > 0 && (
        <HomeCardRow
          title={t.mocksTitle}
          description={t.mocksSubtitle}
          viewAll={t.viewAll}
          explore={{
            to: "/dashboard/mock-tests",
            title: t.mocksExploreTitle,
            subtitle: t.mocksExploreSubtitle,
            icon: NotebookPen,
            count: plural(mockTests.length, "mock test available", "mock tests available"),
          }}
        >
          {popularMocks.map((t) => (
            <TestHomeCard
              key={t._id}
              test={t}
              banner={mockBanners.get(t._id)}
              onStart={() => startMockTest(t._id)}
            />
          ))}
        </HomeCardRow>
      )}

      {latestTyping.length > 0 && (
        <HomeCardRow
          title={t.typingTitle}
          description={t.typingSubtitle}
          viewAll={t.viewAll}
          explore={{
            to: "/typing-test",
            title: t.typingExploreTitle,
            subtitle: t.typingExploreSubtitle,
            icon: Keyboard,
            count: typingTotal ? plural(typingTotal, "typing test", "typing tests") : undefined,
          }}
        >
          {latestTyping.map((t) => (
            <TypingHomeCard key={t._id} test={t} banner={typingBanners.get(t._id)} />
          ))}
        </HomeCardRow>
      )}

      {/* A sample card stands in until PDFs are uploaded. */}
      <HomeCardRow
        title={t.studyTitle}
        description={t.studySubtitle}
        viewAll={t.viewAll}
        explore={{
          to: "/study-material",
          title: t.studyExploreTitle,
          subtitle: t.studyExploreSubtitle,
          icon: FileText,
        }}
      >
        {latestPdfs.length > 0 ? (
          latestPdfs.map((pdf) => <StudyMaterialCard key={pdf._id} pdf={pdf} />)
        ) : (
          <StudyMaterialSampleCard
            title={t.studySampleTitle}
            text={t.studySampleText}
            button={t.studySampleButton}
          />
        )}
      </HomeCardRow>

      {currentAffairs.length > 0 && (
        <HomeCardRow
          title={t.currentAffairsTitle}
          description={t.currentAffairsSubtitle}
          viewAll={t.viewAll}
          explore={{
            to: "/current-affairs",
            title: t.currentAffairsExploreTitle,
            subtitle: t.currentAffairsExploreSubtitle,
            icon: Newspaper,
            count: stats?.currentAffairs.total
              ? plural(stats.currentAffairs.total, "article", "articles")
              : undefined,
          }}
        >
          {currentAffairs.map((a) => (
            <CurrentAffairsHomeCard key={a._id} article={a} />
          ))}
        </HomeCardRow>
      )}

      {popularPapers.length > 0 && (
        <HomeCardRow
          title={t.papersTitle}
          description={t.papersSubtitle}
          viewAll={t.viewAll}
          explore={{
            to: "/dashboard/previous-year-papers",
            title: t.papersExploreTitle,
            subtitle: t.papersExploreSubtitle,
            icon: ScrollText,
            count: plural(papers.length, "paper available", "papers available"),
          }}
        >
          {popularPapers.map((t) => (
            <TestHomeCard key={t._id} test={t} onStart={() => startMockTest(t._id)} />
          ))}
        </HomeCardRow>
      )}

      {/* Optional blocks, off until an admin turns them on in CMS → Home. */}
      <HomeTestimonials />
      <HomeFaqs />
    </SiteShell>
  );
}
