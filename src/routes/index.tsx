import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import * as currentAffairsService from "@/services/currentAffairsService";
import * as categoryService from "@/services/categoryService";
import * as testSeriesService from "@/services/testSeriesService";
import * as testService from "@/services/testService";
import * as mediaService from "@/services/mediaService";
import { unwrapList } from "@/lib/api-unwrap";
import { isPublishedVisible } from "@/lib/publish";
import { useAuth } from "@/hooks/use-auth";
import { getToken, getUser } from "@/lib/auth-store";
import { format } from "date-fns";
import { ArrowRight, CalendarDays, ChevronRight, Eye, FileText, LayoutGrid, PlayCircle, Tag } from "lucide-react";
import {
  PiExamDuotone,
  PiKeyboardDuotone,
  PiNewspaperClippingDuotone,
  PiFilePdfDuotone,
  PiBooksDuotone,
} from "react-icons/pi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SiteShell } from "@/components/site/SiteShell";
import { ExamIcon } from "@/components/site/ExamIcon";
import { categoriesWithSeries } from "@/lib/categories";
import { ArticleImage } from "@/components/site/ArticleImage";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  // localStorage isn't available during SSR, so this check only runs
  // client-side — same reasoning as _authenticated/route.tsx's ssr:false.
  ssr: false,
  beforeLoad: () => {
    const token = getToken();
    const user = getUser();
    if (token && user) {
      throw redirect({ to: "/dashboard/overview" });
    }
  },
  head: () => ({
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
        content: "10L+ aspirants prepare with our free mock tests, PYQ papers and analytics.",
      },
    ],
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
    title: "PDFs",
    subtitle: "Study Materials",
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

// Total grid cells (3 cols x 4 rows). The last card-bearing slot is always
// reserved for the "Explore all exams" cell, so at most MAX_POPULAR_SERIES - 1
// test-series cards are shown before it.
const MAX_POPULAR_SERIES = 12;

// "Popular Exams" row: this many exam cards, then the "Explore all exams" card.
const POPULAR_EXAM_CARDS = 3;

// Home-page exam card, styled after PdfCard: banner image, title, chips,
// meta row and two actions. Exam images are mostly logos, so they're shown
// whole (object-contain) on a soft gradient rather than cropped.
type HomeExam = {
  _id: string;
  name?: string;
  image?: string;
  description?: string;
  isPaid?: boolean;
  totalTests?: number;
  updatedAt?: string;
  createdAt?: string;
};

function ExamCard({ series: s, categoryName }: { series: HomeExam; categoryName: string }) {
  const [imgErrored, setImgErrored] = useState(false);
  const logoUrl = s.image && !imgErrored ? mediaService.resolveMediaUrl(s.image) : undefined;
  const linkProps = {
    to: "/exams/$id" as const,
    params: { id: s._id },
    search: {
      name: s.name,
      category: categoryName,
      image: s.image || undefined,
      description: s.description || undefined,
    },
  };
  const totalTests = Number(s.totalTests) || 0;
  const updated = s.updatedAt ?? s.createdAt;

  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-elevate">
      <Link {...linkProps} className="block">
        <div className="aspect-video w-full grid place-items-center bg-linear-to-br from-primary/15 via-primary/5 to-muted overflow-hidden">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={s.name}
              loading="lazy"
              onError={() => setImgErrored(true)}
              className="h-full w-full object-contain p-6 transition-transform duration-300 group-hover:scale-[1.04]"
            />
          ) : (
            <ExamIcon name={s.name ?? "?"} className="h-20 w-20 text-2xl" />
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <Link
          {...linkProps}
          className="line-clamp-2 font-semibold leading-snug hover:text-primary"
          title={s.name}
        >
          {s.name}
        </Link>

        <div className="flex flex-wrap gap-1.5">
          {categoryName && (
            <span className="inline-flex max-w-44 items-center gap-1 truncate rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
              <Tag className="h-3 w-3 shrink-0" />
              <span className="truncate">{categoryName}</span>
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              s.isPaid
                ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
            }`}
          >
            <Tag className="h-3 w-3 shrink-0" />
            {s.isPaid ? "Paid" : "Free"}
          </span>
        </div>

        <div className="flex items-center justify-between border-b border-border pb-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3.5 w-3.5" />
            {totalTests > 0 ? `${totalTests} Tests` : "Mock tests & PYQs"}
          </span>
          {updated && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" />
              {format(new Date(updated), "MMM d, yyyy")}
            </span>
          )}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          <Button variant="outline" size="sm" asChild>
            <Link {...linkProps}>
              <Eye className="mr-1 h-4 w-4" /> View
            </Link>
          </Button>
          <Button size="sm" asChild className="bg-emerald-600 text-white hover:bg-emerald-700">
            <Link {...linkProps}>
              <PlayCircle className="mr-1 h-4 w-4" /> Practice
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState<string | null>(null);

  // Both endpoints are public — no token sent, works for anonymous visitors.
  const { data: categoriesRes } = useQuery({
    queryKey: ["home-categories"],
    queryFn: () => categoryService.getCategories(),
  });
  const allCategories = [...unwrapList<any>(categoriesRes)].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  // The backend already excludes inactive categories from this endpoint, so
  // membership in this set is also how unpublished categories cascade to
  // hide their test series below, with no extra category-level flag needed.
  const activeCategoryIds = new Set(allCategories.map((c) => c._id));

  const { data: seriesRes } = useQuery({
    queryKey: ["home-series"],
    queryFn: () => testSeriesService.getTestSeries({ isPublished: true, isActive: true }),
  });
  const series = unwrapList<any>(seriesRes)
    .filter((s) => isPublishedVisible(s) && activeCategoryIds.has(s.category?._id ?? s.category))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  // Only categories with at least one published exam get a tab.
  const categories = categoriesWithSeries(allCategories, series);

  const resolvedCat = activeCat ?? categories[0]?._id ?? null;

  const { data: caRes } = useQuery({
    queryKey: ["home-current-affairs"],
    queryFn: () => currentAffairsService.getCurrentAffairs({ limit: 4 }),
  });
  const currentAffairs = unwrapList<any>(caRes);

  // GET /api/tests is public — the service/API has no isPaid query param, so
  // "free" is filtered client-side; sorted by attempts to surface the most
  // popular ones as "Top Free Mock Tests".
  const { data: freeTestsRes } = useQuery({
    queryKey: ["home-free-tests"],
    queryFn: () => testService.getTests({ paperType: "mock", isPublished: true, isActive: true }),
  });
  const visibleSeriesIds = new Set(series.map((s) => s._id));
  const mockTests = unwrapList<any>(freeTestsRes).filter(isPublishedVisible);
  const freeTests = mockTests
    .filter((t) => isPublishedVisible(t) && !t.isPaid && visibleSeriesIds.has(typeof t.testSeries === "object" ? t.testSeries?._id : t.testSeries))
    .sort((a, b) => (b.attemptsCount ?? 0) - (a.attemptsCount ?? 0))
    .slice(0, 3);

  // "Popular Exams": ranked by total attempts across each exam's mock tests
  // (free and paid). Ties — including exams nobody has attempted yet — keep
  // the admin order from `series`, since Array.prototype.sort is stable.
  const attemptsBySeries = new Map<string, number>();
  for (const t of mockTests) {
    const id = typeof t.testSeries === "object" ? t.testSeries?._id : t.testSeries;
    if (id) attemptsBySeries.set(id, (attemptsBySeries.get(id) ?? 0) + (t.attemptsCount ?? 0));
  }
  const popularExams = [...series]
    .sort((a, b) => (attemptsBySeries.get(b._id) ?? 0) - (attemptsBySeries.get(a._id) ?? 0))
    .slice(0, POPULAR_EXAM_CARDS);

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
        <div className="flex items-end justify-between mb-6">
          <h2 className="text-2xl md:text-3xl font-display font-bold">All Exams</h2>
          <Link to="/exams" className="text-sm font-medium text-primary hover:underline flex items-center gap-1">
            View All Exams <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {categories.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">No exam categories yet.</Card>
        ) : (
          <Tabs value={resolvedCat ?? undefined} onValueChange={setActiveCat} className="w-full">
            <TabsList className="bg-transparent p-0 h-auto flex flex-wrap gap-2 mb-6 justify-start">
              {categories.map((c) => (
                <TabsTrigger
                  key={c._id}
                  value={c._id}
                  className="rounded-full border border-border bg-background px-4 py-2 text-sm data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:border-primary"
                >
                  {tabLabel(c.name)}
                </TabsTrigger>
              ))}
            </TabsList>
            {categories.map((c) => {
              const realList = series.filter((s) => (s.category?._id ?? s.category) === c._id);
              // Reserve the last grid cell for "Explore all exams" — it always follows
              // immediately after the last card, whichever cell that happens to be.
              const list = realList.slice(0, MAX_POPULAR_SERIES - 1);
              return (
                <TabsContent key={c._id} value={c._id} className="m-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-4 gap-4">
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

      {/* POPULAR EXAMS */}
      {popularExams.length > 0 && (
        <section className="container mx-auto px-4 lg:px-6 pb-14">
          <div className="flex items-end justify-between mb-6">
            <h2 className="text-2xl md:text-3xl font-display font-bold">Popular Exams</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {popularExams.map((s) => (
              <ExamCard key={s._id} series={s} categoryName={s.category?.name ?? ""} />
            ))}
            <Link to="/exams" className="group">
              <Card className="h-full min-h-64 p-6 flex flex-col items-center justify-center gap-4 text-center border-dashed border-primary/40 bg-linear-to-br from-primary/10 via-primary/5 to-transparent hover:border-primary hover:shadow-elevate transition">
                <span className="h-14 w-14 grid place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg transition duration-300 group-hover:scale-110">
                  <LayoutGrid className="h-7 w-7" />
                </span>
                <div>
                  <div className="font-display font-semibold text-lg">Explore all exams</div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    SSC, Banking, Railways, UPSC and more
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                  View all <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </Card>
            </Link>
          </div>
        </section>
      )}

      {/* FREE MOCK + CURRENT AFFAIRS */}
      <section className="container mx-auto px-4 lg:px-6 pb-16 grid lg:grid-cols-[2fr_1fr] gap-6">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg">Top Free Mock Tests</h3>
            <Link to="/exams" className="text-xs text-primary hover:underline">View All</Link>
          </div>
          {freeTests.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No free mock tests available yet.</p>
          ) : (
            <div className="grid sm:grid-cols-3 gap-3">
              {freeTests.map((t) => (
                <div key={t._id} className="rounded-lg border border-border p-3">
                  <Badge variant="secondary" className="mb-2 bg-success/15 text-success-foreground">FREE</Badge>
                  <div className="font-semibold text-sm leading-snug line-clamp-2">{t.title}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {t.totalQuestions ?? 0} Questions · {t.duration ?? 0} Mins
                  </div>
                  <div className="text-xs text-muted-foreground">{(t.attemptsCount ?? 0).toLocaleString()} Attempts</div>
                  <Button size="sm" className="mt-3 w-full" onClick={() => startMockTest(t._id)}>
                    Start Test
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg">Latest Current Affairs</h3>
            <Link to="/current-affairs" className="text-xs text-primary hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {currentAffairs.map((a) => (
              <Link
                key={a._id}
                to="/current-affairs/$id"
                params={{ id: a._id }}
                className="flex gap-3 rounded-lg border border-border p-2.5 hover:border-primary transition"
              >
                <ArticleImage image={a.image} alt={a.title} className="h-14 w-14 rounded-lg" />
                <div className="min-w-0 flex-1">
                  <Badge className="mb-1 bg-primary/15 text-primary border-transparent text-[10px]">{a.category}</Badge>
                  <div className="font-semibold text-sm leading-snug line-clamp-2">{a.title}</div>
                  {a.summary && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{a.summary}</p>}
                  <div className="text-[11px] text-muted-foreground mt-1">
                    {new Date(a.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                  </div>
                </div>
              </Link>
            ))}
            {currentAffairs.length === 0 && <p className="text-sm text-muted-foreground">No current affairs yet.</p>}
          </div>
        </Card>
      </section>
    </SiteShell>
  );
}
