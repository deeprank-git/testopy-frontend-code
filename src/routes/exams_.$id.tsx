import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { queryOptions, useQuery } from "@tanstack/react-query";
import {
  LayoutGrid, ClipboardList, FileText,
  ExternalLink, Globe, Download, ArrowLeft,
  Landmark, Clock,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ExamIcon } from "@/components/site/ExamIcon";
import * as categoryService from "@/services/categoryService";
import * as mediaService from "@/services/mediaService";
import * as testSeriesService from "@/services/testSeriesService";
import * as testService from "@/services/testService";
import { unwrapItem, unwrapList } from "@/lib/api-unwrap";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import {
  formatImportantDateEntry,
  sortImportantDates,
  IMPORTANT_DATE_TINTS,
  ImportantDateIcon,
  type ImportantDates,
} from "@/lib/important-dates";
import { isPublishedVisible } from "@/lib/publish";
import { DETAIL_STALE_MS, examSeo, loadHeadData, pageHead } from "@/lib/page-meta";
import { examPageLinks } from "@/lib/exam-links";
import { shortTestTitle, testStage } from "@/lib/exam-tests";
import type { ExamDetails } from "@/lib/exam-details";
import { ExamDetailSections } from "@/components/site/ExamDetailSections";

type SeriesApiData = {
  name: string;
  description?: string;
  image?: string;
  officialWebsite?: string;
  applyLink?: string;
  notificationPdf?: string;
  importantDates?: ImportantDates;
  examDetails?: ExamDetails;
  isPublished?: boolean;
  isActive?: boolean;
  category?: { _id?: string } | string;
};

const seriesQuery = (id: string) =>
  queryOptions({
    queryKey: ["exam-series-detail", id],
    queryFn: () => testSeriesService.getTestSeriesById(id),
    staleTime: DETAIL_STALE_MS,
  });
const categoriesQuery = queryOptions({
  queryKey: ["exam-categories-visibility"],
  queryFn: () => categoryService.getCategories(),
  staleTime: DETAIL_STALE_MS,
});
// GET /api/tests?testSeries= is public as of the latest backend change —
// confirmed to return 200 without a token, so this list renders for
// anonymous visitors too. Only actually starting a test is gated.
const seriesTestsQuery = (id: string) =>
  queryOptions({
    queryKey: ["exam-series-tests", id],
    queryFn: () => testService.getTests({ testSeries: id, isPublished: true, isActive: true }),
    staleTime: DETAIL_STALE_MS,
  });

// Backend documents that non-admin callers should already be forced to
// isActive:true/isPublished:true here, but that hasn't held up in practice, so
// the series' own flags are re-checked, plus its category's active status — a
// direct link to an unpublished series or one under an unpublished category
// must not work.
function isSeriesVisible(series: SeriesApiData | null, categoriesRes: unknown) {
  const activeCategoryIds = new Set(unwrapList<{ _id: string }>(categoriesRes).map((c) => c._id));
  const categoryId = typeof series?.category === "object" ? series.category?._id : series?.category;
  return isPublishedVisible(series) && !!categoryId && activeCategoryIds.has(categoryId);
}

type SectionId = "overview" | "mocks" | "pyp";
const SECTION_IDS: SectionId[] = ["overview", "mocks", "pyp"];

type SeriesSearch = {
  name?: string;
  category?: string;
  image?: string;
  description?: string;
  /** Opens a section directly, e.g. ?tab=mocks from "All SSC CGL mock tests". */
  tab?: SectionId;
};

export const Route = createFileRoute("/exams_/$id")({
  validateSearch: (search: Record<string, unknown>): SeriesSearch => {
    const result: SeriesSearch = {};
    if (typeof search.name === "string") result.name = search.name;
    if (typeof search.category === "string") result.category = search.category;
    if (typeof search.image === "string") result.image = search.image;
    if (typeof search.description === "string") result.description = search.description;
    if (SECTION_IDS.includes(search.tab as SectionId)) result.tab = search.tab as SectionId;
    return result;
  },
  // Loads the series (and, if visible, its tests) into the query cache for the
  // page below, and builds the page title from it (lib/page-meta.ts).
  loader: ({ params, context: { queryClient } }) =>
    loadHeadData(async () => {
      const [seriesRes, categoriesRes] = await Promise.all([
        queryClient.ensureQueryData({ ...seriesQuery(params.id), revalidateIfStale: true }),
        queryClient.ensureQueryData({ ...categoriesQuery, revalidateIfStale: true }),
      ]);
      const series = unwrapItem<SeriesApiData>(seriesRes);
      if (!series || !isSeriesVisible(series, categoriesRes)) return null;
      await queryClient
        .ensureQueryData({ ...seriesTestsQuery(params.id), revalidateIfStale: true })
        .catch(() => undefined); // the page retries the list itself
      return examSeo(series, `/exams/${params.id}`);
    }),
  head: ({ loaderData, params }) =>
    pageHead({
      ...(loaderData?.item ?? { title: "Government Exams" }),
      path: `/exams/${params.id}`,
      noindex: loaderData?.notFound,
    }),
  component: TestSeriesDetailPage,
});

// Mock Test / Previous Year Question Paper tabs both list real Tests for
// this series, split by Test.paperType ("mock" vs "previous_year") — same
// convention as the logged-in equivalent page at dashboard.test-series.$id.tsx.
// Header links, Quick Links and Important Dates come from the real TestSeries
// doc, and so do Eligibility / Exam Pattern / Syllabus (examDetails, written by admins).
const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "mocks", label: "Mock Tests", icon: ClipboardList },
  { id: "pyp", label: "Previous Year Papers", icon: FileText },
] as const;


// hrefs for officialWebsite/applyLink/notificationPdf are filled in at render
// time from the fetched series doc.
const QUICK_LINKS_CONFIG = [
  { label: "Official Website", icon: Globe, key: "officialWebsite" as const },
  { label: "Apply Online", icon: ExternalLink, key: "applyLink" as const },
  { label: "Notification PDF", icon: Download, key: "notificationPdf" as const },
];

function TestSeriesDetailPage() {
  const { id } = Route.useParams();
  const { name, category, image, description } = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { tab } = Route.useSearch();
  // The section the student picked (or linked to with ?tab=). Until they pick
  // one, the page opens on the exam's tests rather than its overview, so
  // choosing an exam leads straight to practice.
  const [picked, setPicked] = useState<SectionId | undefined>(tab);
  useEffect(() => setPicked(tab), [tab]);
  const pickSection = (id: SectionId) => {
    setPicked(id);
    navigate({ to: ".", search: (prev: SeriesSearch) => ({ ...prev, tab: id }), replace: true, resetScroll: false } as never);
  };

  const { data: seriesRes, isLoading: seriesLoading } = useQuery(seriesQuery(id));
  const series = unwrapItem<SeriesApiData>(seriesRes);

  // Nothing renders until the series and its category check out (isSeriesVisible).
  const { data: categoriesRes } = useQuery(categoriesQuery);
  const seriesVisible = isSeriesVisible(series, categoriesRes);

  const { data: testsRes, isLoading: testsLoading } = useQuery({
    ...seriesTestsQuery(id),
    enabled: seriesVisible,
  });
  const tests = unwrapList<any>(testsRes).filter(isPublishedVisible);
  const mockTests = tests.filter((t) => t.paperType !== "previous_year");
  const pypTests = tests.filter((t) => t.paperType === "previous_year");
  const activeSection: SectionId =
    picked ?? (testsLoading ? "mocks" : mockTests.length ? "mocks" : pypTests.length ? "pyp" : "overview");
  // Tab counts are tests a student can take now — a published test with no
  // questions attached yet is listed below as "coming soon" but not counted.
  const isReady = (t: { totalQuestions?: number }) => (t.totalQuestions ?? 0) > 0;
  const sectionCount: Partial<Record<SectionId, number>> = testsLoading
    ? {}
    : { mocks: mockTests.filter(isReady).length, pyp: pypTests.filter(isReady).length };

  const displayName = series?.name ?? name ?? "Test Series";
  const rawImage = series?.image ?? image;
  const logoUrl = rawImage ? mediaService.resolveMediaUrl(rawImage) : undefined;
  const displayDescription = (series?.description ?? description ?? "").trim();
  const notificationPdfUrl = series?.notificationPdf
    ? mediaService.resolveMediaUrl(series.notificationPdf)
    : undefined;
  // Only links the exam actually has — buttons for missing ones are hidden.
  const links = examPageLinks(series, notificationPdfUrl);
  const quickLinks = QUICK_LINKS_CONFIG.filter(({ key }) => links[key]);
  // Exact dates, free text ("December 2026", "TBA"), or both — see lib/important-dates.ts.
  const importantDates = sortImportantDates(series?.importantDates).map(([label, v], i) => ({
    label,
    date: formatImportantDateEntry(v),
    tint: IMPORTANT_DATE_TINTS[i % IMPORTANT_DATE_TINTS.length],
  }));

  // Checked from client-side auth state first — if logged out, this never
  // calls any protected endpoint (no GET /api/tests/:id, no
  // POST /api/test-attempts/start); it just toasts and sends the visitor to
  // login with a redirect back to this exact test's instructions page.
  const startTest = (testId: string, kind: "mock" | "pyp") => {
    if (!user) {
      toast.error(kind === "mock" ? "Login to access mock test" : "Login to access previous year question paper");
      navigate({ to: "/auth", search: { mode: "login", redirect: `/test/${testId}/instructions` } as never });
      return;
    }
    navigate({ to: "/test/$testId/instructions", params: { testId } });
  };

  if (!seriesLoading && !seriesVisible) {
    return (
      <SiteShell>
        <div className="container mx-auto px-4 lg:px-6 pt-6 pb-16">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Exams", to: "/exams" }]} />
          <Card className="p-10 text-center mt-6">
            <h1 className="text-xl font-display font-bold mb-2">Test Series Not Available</h1>
            <p className="text-sm text-muted-foreground mb-4">
              This test series isn't published yet or is no longer active.
            </p>
            <Button onClick={() => navigate({ to: "/exams" })}>Back to Exams</Button>
          </Card>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <div className="container mx-auto px-4 lg:px-6 pt-6 pb-16 space-y-4">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Exams", to: "/exams" }, { label: displayName }]} />

        <Button
          variant="ghost"
          size="sm"
          className="-ml-2"
          onClick={() => navigate({ to: "/exams" })}
        >
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Categories
        </Button>

        <div className="grid lg:grid-cols-[220px_minmax(0,1fr)_260px] gap-4 items-start">
          {/* Scoped mini sidebar */}
          <Card className="p-4 h-fit">
            <div className="flex items-center gap-3">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="h-11 w-11 rounded-full object-cover shrink-0" />
              ) : (
                <ExamIcon name={displayName} className="h-11 w-11 text-sm shrink-0" />
              )}
              <div className="min-w-0">
                <div className="font-display font-bold text-sm truncate">{displayName}</div>
                {category && <div className="text-xs text-muted-foreground truncate">{category}</div>}
              </div>
            </div>
            <nav className="mt-4 -mx-1 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => pickSection(item.id)}
                    className={cn(
                      "w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-left transition-colors",
                      active ? "bg-primary/10 text-primary font-semibold" : "text-foreground/80 hover:bg-muted",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
                    {sectionCount[item.id] !== undefined && (
                      <span className={cn("shrink-0 rounded-full px-1.5 text-[11px] font-semibold tabular-nums", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                        {sectionCount[item.id]}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </Card>

          {/* Center content */}
          <div className="space-y-5 min-w-0">
            <Card className="p-5 lg:p-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  {logoUrl ? (
                    <img src={logoUrl} alt="" className="h-14 w-14 rounded-full object-cover shrink-0 ring-2 ring-border" />
                  ) : (
                    <div className="h-14 w-14 rounded-full bg-gradient-to-br from-red-700 to-red-900 ring-2 ring-amber-400 grid place-items-center shrink-0">
                      <Landmark className="h-7 w-7 text-amber-300" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h1 className="text-xl md:text-2xl font-display font-extrabold">{displayName}</h1>
                    {displayDescription && (
                      <p className="text-sm text-muted-foreground mt-1.5">{displayDescription}</p>
                    )}
                  </div>
                </div>
                {(links.applyLink || links.notificationPdf) && (
                  <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
                    {links.applyLink && (
                      <Button className="flex-1 sm:flex-none" asChild>
                        <a href={links.applyLink} target="_blank" rel="noopener noreferrer">
                          Apply Online <ExternalLink className="h-4 w-4 ml-1.5" />
                        </a>
                      </Button>
                    )}
                    {links.notificationPdf && (
                      <Button variant="outline" className="flex-1 sm:flex-none" asChild>
                        <a href={links.notificationPdf} target="_blank" rel="noopener noreferrer">
                          <Download className="h-4 w-4 mr-1.5" /> Download Notification
                        </a>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>

            {/* Important Dates belong to the Overview tab only. */}
            {activeSection === "overview" && (
            <Card className="p-5 lg:p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display font-bold text-lg">Important Dates</h2>
              </div>
              {importantDates.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">No important dates added yet.</p>
              ) : (
                <div className="relative">
                  <div className="absolute top-6 left-0 right-0 h-px bg-border" />
                  <div className="relative grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-y-4">
                    {importantDates.map((d) => (
                      <div key={d.label} className="text-center px-1">
                        <div className={cn("h-12 w-12 rounded-full grid place-items-center mx-auto", d.tint)}>
                          <ImportantDateIcon className="h-5 w-5" />
                        </div>
                        <div className="text-xs font-semibold mt-2.5 truncate" title={d.label}>{d.label}</div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 wrap-break-word">{d.date}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
            )}

            {activeSection === "overview" && (
              <Card className="p-5 lg:p-6">
                <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
                  <div>
                    <h2 className="text-xl md:text-2xl font-display font-extrabold">Exam Details</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Get complete information about eligibility, exam pattern and syllabus.
                    </p>
                  </div>
                  {/* The exam's notification PDF, when one has been uploaded */}
                  {links.notificationPdf && (
                    <Button size="lg" className="h-auto py-2.5 px-5" asChild>
                      <a href={links.notificationPdf} target="_blank" rel="noopener noreferrer">
                        <Download className="h-5 w-5 mr-2 shrink-0" />
                        <span className="text-left leading-tight">
                          <span className="block text-sm font-semibold">Download All Details</span>
                          <span className="block text-[11px] font-normal opacity-90">PDF (Complete Guide)</span>
                        </span>
                      </a>
                    </Button>
                  )}
                </div>

                <ExamDetailSections details={series?.examDetails} />
              </Card>
            )}

            {activeSection === "mocks" && (
              <Card className="p-5 lg:p-6">
                <h2 className="font-display font-bold text-lg mb-1">{displayName} Mock Tests</h2>
                <p className="text-sm text-muted-foreground mb-5">Full-length tests in the real exam pattern. Each one is timed and scored.</p>
                {testsLoading ? (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
                  </div>
                ) : mockTests.length === 0 ? (
                  <EmptyTests
                    text="No mock tests for this exam yet."
                    other={pypTests.length ? { label: `See ${pypTests.length} previous year papers`, onClick: () => pickSection("pyp") } : undefined}
                  />
                ) : (
                  <TestGroups tests={mockTests} examName={displayName} logoUrl={logoUrl} kind="mock" onStart={startTest} />
                )}
              </Card>
            )}

            {activeSection === "pyp" && (
              <Card className="p-5 lg:p-6">
                <h2 className="font-display font-bold text-lg mb-1">{displayName} Previous Year Papers</h2>
                <p className="text-sm text-muted-foreground mb-5">Actual papers from past exams, attempted like a mock test.</p>
                {testsLoading ? (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
                  </div>
                ) : pypTests.length === 0 ? (
                  <EmptyTests
                    text="No previous year papers for this exam yet."
                    other={mockTests.length ? { label: `See ${mockTests.length} mock tests`, onClick: () => pickSection("mocks") } : undefined}
                  />
                ) : (
                  <TestGroups tests={pypTests} examName={displayName} logoUrl={logoUrl} kind="pyp" onStart={startTest} />
                )}
              </Card>
            )}
          </div>

          {/* Right panel */}
          <aside className="space-y-4">
            <Card className="p-4">
              <h3 className="font-display font-bold text-sm mb-3">Quick Links</h3>
              {quickLinks.length === 0 && (
                <p className="text-sm text-muted-foreground px-2 py-1">No links added for this exam yet.</p>
              )}
              <ul className="space-y-1">
                {quickLinks.map(({ label, icon: Icon, key }) => {
                  const href = links[key];
                  return (
                    <li key={label}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-md px-2 py-2 text-sm hover:bg-muted transition-colors"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-primary" />
                          {label}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </aside>
        </div>
      </div>
    </SiteShell>
  );
}

type ExamTest = {
  _id: string;
  title?: string;
  totalQuestions?: number;
  totalMarks?: number;
  duration?: number;
  attemptsCount?: number;
};

/** Tests listed as compact rows, grouped by the stage named in their titles (Tier-I, Tier-II · Paper-I…). */
function TestGroups({
  tests,
  examName,
  logoUrl,
  kind,
  onStart,
}: {
  tests: ExamTest[];
  examName: string;
  logoUrl?: string;
  kind: "mock" | "pyp";
  onStart: (id: string, kind: "mock" | "pyp") => void;
}) {
  const groups = new Map<string, ExamTest[]>();
  const sorted = [...tests].sort((a, b) =>
    (a.title ?? "").localeCompare(b.title ?? "", "en", { numeric: true }),
  );
  for (const t of sorted) {
    const stage = testStage(t.title) ?? "";
    if (!groups.has(stage)) groups.set(stage, []);
    groups.get(stage)!.push(t);
  }
  const ordered = [...groups.entries()].sort(([a], [b]) =>
    !a ? 1 : !b ? -1 : a.localeCompare(b, "en", { numeric: true }),
  );
  const showHeadings = ordered.length > 1 || !!ordered[0]?.[0];

  return (
    <div className="space-y-6">
      {ordered.map(([stage, list]) => (
        <section key={stage || "other"}>
          {showHeadings && (
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <span className="rounded-md bg-primary/10 px-2 py-0.5 text-primary">{stage || "Other"}</span>
              <span className="text-muted-foreground font-normal">
                {readyCount(list)} {kind === "mock" ? (readyCount(list) === 1 ? "test" : "tests") : readyCount(list) === 1 ? "paper" : "papers"}
                {readyCount(list) < list.length && ` · ${list.length - readyCount(list)} coming soon`}
              </span>
            </h3>
          )}
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {list.map((t) => {
              const ready = (t.totalQuestions ?? 0) > 0;
              return (
              <li key={t._id} className={cn("flex items-center gap-3 p-3.5 sm:px-4", !ready && "bg-muted/40")}>
                {logoUrl ? (
                  <img src={logoUrl} alt="" className="hidden sm:block h-9 w-9 rounded-lg border border-border bg-white object-contain p-0.5 shrink-0" />
                ) : (
                  <span className="hidden sm:grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary shrink-0">
                    {kind === "mock" ? <ClipboardList className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-sm leading-snug">
                    {shortTestTitle(t.title, examName, { keepYear: kind === "pyp" })}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    {ready ? (
                      <span className="flex items-center gap-1"><FileText className="h-3.5 w-3.5" />{t.totalQuestions} questions</span>
                    ) : (
                      <span className="font-medium text-foreground/70">Questions are being added</span>
                    )}
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{t.duration ?? 0} min</span>
                    {t.totalMarks ? <span>{t.totalMarks} marks</span> : null}
                    {(t.attemptsCount ?? 0) > 0 && (
                      <span>{t.attemptsCount} {t.attemptsCount === 1 ? "attempt" : "attempts"}</span>
                    )}
                  </div>
                </div>
                {ready ? (
                  <Button size="sm" className="shrink-0 rounded-full" onClick={() => onStart(t._id, kind)}>
                    {kind === "mock" ? "Start Test" : "Attempt"}
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" className="shrink-0 rounded-full" disabled>
                    Coming soon
                  </Button>
                )}
              </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

const readyCount = (list: ExamTest[]) => list.filter((t) => (t.totalQuestions ?? 0) > 0).length;

function EmptyTests({ text, other }: { text: string; other?: { label: string; onClick: () => void } }) {
  return (
    <div className="py-8 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      {other && (
        <Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={other.onClick}>
          {other.label}
        </Button>
      )}
    </div>
  );
}
