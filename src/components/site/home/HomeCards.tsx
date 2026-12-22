import { useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Gauge,
  HelpCircle,
  PlayCircle,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ArticleImage } from "@/components/site/ArticleImage";
import { ExamLogo } from "@/components/brand/ExamLogo";
import { TypingBadges } from "@/components/site/typing/TypingBadges";
import { SmartImage } from "@/components/brand/SmartImage";
import { GlyphTile, LANGUAGE_THEME } from "@/components/site/typing/TypingTestCard";
import { CARD_IMAGE_SIZES, type CardImage } from "@/lib/card-images";
import { resolveMediaUrl } from "@/services/mediaService";
import { formatCount } from "@/lib/study-material";
import { testStage, testCountParts, type ExamTestSummary } from "@/lib/exam-tests";
import {
  LANGUAGE_GLYPHS as GLYPH,
  LANGUAGE_LABELS,
  formatDuration,
  type TypingTest,
} from "@/lib/typing/types";
import { cn } from "@/lib/utils";
import { CategoryGlyph } from "@/components/brand/category-visuals";
import { seriesLogo } from "@/lib/series-logo";
import { fillToken } from "@/lib/cms/template";

// Home-page building blocks. Same structure as the original homepage —
// section heading, a row of three cards, then an "Explore all" card — with a
// calmer, more refined visual treatment: white 16px-radius cards, 1px borders,
// soft shadows, and 200ms hover transitions.

/** Base surface for every home card. */
export const CARD =
  "group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(15_23_42/0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_12px_32px_-16px_rgb(112_71_245/0.35)] motion-reduce:transform-none";

// Start / Attempt use the default (purple) primary button; this only keeps
// the card buttons a touch shorter than page-level ones.
const START_BUTTON = "font-semibold";

function Tag({
  children,
  tone = "blue",
}: {
  children: ReactNode;
  tone?: "blue" | "slate" | "violet";
}) {
  const tones = {
    blue: "bg-primary-soft text-primary",
    slate: "bg-muted text-muted-foreground",
    violet: "bg-brand-violet/10 text-brand-violet",
  };
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center truncate rounded-md px-2 py-0.5 text-[11px] font-semibold",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

function Meta({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {children}
    </span>
  );
}

// ─── Section + row ──────────────────────────────────────────────────────────

type ExploreTo =
  | "/exams"
  | "/typing-test"
  | "/dashboard/mock-tests"
  | "/dashboard/previous-year-papers"
  | "/current-affairs"
  | "/study-material";

export function HomeSection({
  title,
  description,
  link,
  children,
  className,
}: {
  title: string;
  description?: string;
  link?: { to: ExploreTo; label: string };
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("container mx-auto px-4 pb-16 lg:px-6", className)}>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold tracking-tight md:text-[1.85rem]">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground md:text-[15px]">{description}</p>
          )}
        </div>
        {link && (
          <Link
            to={link.to}
            className="group hidden shrink-0 items-center gap-1 text-sm font-semibold text-primary sm:inline-flex"
          >
            {link.label}
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export type Explore = {
  to: ExploreTo;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  /** Optional real count shown on the card, e.g. "14 mock tests". */
  count?: string;
};

export function ExploreCard({
  explore,
  viewAll,
  className,
}: {
  explore: Explore;
  /** Admin CMS text ("home.sections"). */
  viewAll: string;
  className?: string;
}) {
  const Icon = explore.icon;
  return (
    <Link
      to={explore.to}
      className={cn(
        "group flex min-h-56 flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-primary/30 bg-linear-to-b from-primary-soft to-card p-6 text-center transition duration-200 hover:border-primary/60 hover:shadow-[0_12px_32px_-16px_rgb(112_71_245/0.35)]",
        className,
      )}
    >
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-[0_8px_20px_-8px_rgb(112_71_245/0.7)] transition-transform duration-200 group-hover:scale-105 motion-reduce:transform-none">
        <Icon className="h-6 w-6" />
      </span>
      <div>
        <div className="font-display text-lg font-bold">{explore.title}</div>
        <p className="mt-1 text-sm text-muted-foreground">{explore.subtitle}</p>
        {explore.count && (
          <p className="mt-2 text-xs font-semibold text-primary">{explore.count}</p>
        )}
      </div>
      <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
        {viewAll}
        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
      </span>
    </Link>
  );
}

/** Section heading, then the cards and an "Explore all" card in one row of 4. */
export function HomeCardRow({
  title,
  description,
  explore,
  viewAll,
  children,
}: {
  title: string;
  description?: string;
  explore: Explore;
  /** The "View all" link and card label (admin CMS, "home.sections"). */
  viewAll: string;
  children: ReactNode;
}) {
  return (
    <HomeSection title={title} description={description} link={{ to: explore.to, label: viewAll }}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {children}
        <ExploreCard explore={explore} viewAll={viewAll} />
      </div>
    </HomeSection>
  );
}

// ─── All exams ──────────────────────────────────────────────────────────────

export type GridExam = {
  _id: string;
  name: string;
  image?: string;
  description?: string;
  summary?: ExamTestSummary;
};

export type ExamCategoryTab = { _id: string; label: string; name: string; exams: GridExam[] };

/** Category pills (horizontally scrollable) over a 3-column exam grid + "Explore all exams". */
export function ExamDirectory({
  tabs,
  totalExams,
  viewAllLabel,
  exploreAllLabel,
}: {
  tabs: ExamCategoryTab[];
  totalExams?: number;
  /** Admin CMS text ("home.sections"). {count} is the number of exams. */
  viewAllLabel: string;
  exploreAllLabel: string;
}) {
  const [active, setActive] = useState(tabs[0]?._id);
  const current = tabs.find((t) => t._id === active) ?? tabs[0];
  const railRef = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) =>
    railRef.current?.scrollBy({ left: dir * 280, behavior: "smooth" });

  if (!current) return null;
  return (
    <>
      <div className="mb-6 flex items-center gap-2">
        <button
          type="button"
          aria-label="Scroll categories left"
          onClick={() => scroll(-1)}
          className="hidden h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground md:grid"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div
          ref={railRef}
          role="tablist"
          aria-label="Exam categories"
          className="no-scrollbar -mx-4 flex flex-1 gap-2 overflow-x-auto scroll-smooth px-4 [mask-image:linear-gradient(to_right,black_calc(100%-48px),transparent)] md:mx-0 md:px-0.5 md:py-1"
        >
          {tabs.map((t) => {
            const on = t._id === current._id;
            return (
              <button
                key={t._id}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="exam-grid"
                onClick={() => setActive(t._id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border py-1.5 pl-1.5 pr-4 text-sm font-medium transition duration-200",
                  on
                    ? "border-primary bg-primary text-primary-foreground shadow-[0_6px_16px_-8px_rgb(112_71_245/0.8)]"
                    : "border-border bg-card text-foreground/80 hover:-translate-y-px hover:border-primary/40 hover:text-primary",
                )}
              >
                <CategoryGlyph
                  name={t.name}
                  className="h-6 w-6 rounded-full"
                  iconClassName="h-[60%] w-[60%]"
                />
                {t.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Scroll categories right"
          onClick={() => scroll(1)}
          className="hidden h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground md:grid"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <Button className="hidden shrink-0 rounded-full px-5 lg:inline-flex" asChild>
          <Link to="/exams">
            {viewAllLabel} <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </div>

      <div
        id="exam-grid"
        role="tabpanel"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4"
      >
        {current.exams.map((exam) => {
          const parts = testCountParts(exam.summary);
          return (
            <Link
              key={exam._id}
              to="/exams/$id"
              params={{ id: exam._id }}
              search={{
                name: exam.name,
                category: current.name,
                image: seriesLogo(exam),
                description: exam.description || undefined,
              }}
              className={cn(CARD, "flex-row items-center gap-3.5 p-3.5")}
            >
              <ExamLogo name={exam.name} image={seriesLogo(exam)} className="h-12 w-12" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-semibold leading-snug">{exam.name}</span>
                {parts.length > 0 && (
                  <span className="mt-0.5 block truncate text-xs font-medium text-emerald-700">
                    {parts.join(" · ")}
                  </span>
                )}
              </span>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition duration-200 group-hover:bg-primary group-hover:text-primary-foreground">
                <ChevronRight className="h-4 w-4" />
              </span>
            </Link>
          );
        })}
        <Link
          to="/exams"
          className="group flex min-h-[76px] items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/30 bg-primary-soft/70 p-3.5 font-semibold text-primary transition duration-200 hover:border-primary/60 hover:bg-primary-soft"
        >
          {fillToken(
            exploreAllLabel,
            "count",
            totalExams ? totalExams.toLocaleString("en-IN") : "",
          )}
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </div>
    </>
  );
}

// ─── Mock tests & previous papers ───────────────────────────────────────────

// ─── Card banner ────────────────────────────────────────────────────────────

/**
 * Photo strip at the top of a test card: one fixed 2:1 box, the photo
 * cropped to fill it, a slow zoom on hover and a soft fade into the card
 * body. It is decoration only: every fact on the card stays HTML text below.
 */
function CardBannerImage({
  image,
  fallback,
  children,
}: {
  image?: { src: string; srcSet?: string; alt: string } | null;
  fallback: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="relative aspect-[2/1] overflow-hidden bg-muted">
      <SmartImage
        src={image?.src}
        srcSet={image?.srcSet}
        sizes={CARD_IMAGE_SIZES}
        alt={image?.alt ?? ""}
        className="h-full w-full"
        imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transform-none"
        fallback={fallback}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/45 via-slate-950/5 to-transparent"
      />
      {children}
    </div>
  );
}

export type HomeTestCardData = {
  _id: string;
  title: string;
  totalQuestions?: number;
  duration?: number;
  attemptsCount?: number;
  paperType?: string;
  exam?: { _id: string; name: string; image?: string; categoryName?: string };
};

/** A mock test or previous-year paper: exam identity, title, facts, View + Start. */
export function TestHomeCard({
  test,
  onStart,
  banner,
}: {
  test: HomeTestCardData;
  onStart: () => void;
  /** Photo for the top of the card; without one the card keeps its compact header. */
  banner?: CardImage;
}) {
  const exam = test.exam;
  const isPaper = test.paperType === "previous_year";
  const stage = testStage(test.title);
  const identity = (
    <div className="min-w-0">
      <div className="truncate text-sm font-bold">{exam?.name}</div>
      {exam?.categoryName && (
        <div className="truncate text-xs text-muted-foreground">{exam.categoryName}</div>
      )}
    </div>
  );
  return (
    <article className={CARD}>
      {banner ? (
        <>
          <CardBannerImage
            image={banner}
            fallback={
              <div className="h-full w-full bg-linear-to-br from-primary-soft to-violet-100" />
            }
          />
          {/* The exam's own logo straddles the photo edge, small enough not to compete. */}
          <div className="relative flex min-h-[3.25rem] items-center gap-3 px-4 pt-2.5">
            {exam && (
              <ExamLogo
                name={exam.name}
                image={seriesLogo(exam)}
                className="absolute -top-7 left-4 h-12 w-12 shadow-[0_6px_16px_-6px_rgb(15_23_42/0.35)] ring-4 ring-card"
              />
            )}
            <div className={cn("min-w-0", exam && "pl-[3.75rem]")}>{identity}</div>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-3 border-b border-border bg-linear-to-b from-muted/60 to-card px-4 py-3.5">
          {exam && <ExamLogo name={exam.name} image={seriesLogo(exam)} className="h-11 w-11" />}
          {identity}
        </div>
      )}

      <div className={cn("flex flex-1 flex-col gap-3 p-4", banner && "pt-3")}>
        <button
          type="button"
          onClick={onStart}
          className="line-clamp-2 min-h-[2.75rem] text-left font-semibold leading-snug transition-colors hover:text-primary"
          title={test.title}
        >
          {test.title}
        </button>

        <div className="flex flex-wrap gap-1.5">
          <Tag tone={isPaper ? "violet" : "blue"}>
            {isPaper ? "Previous Year Paper" : "Mock Test"}
          </Tag>
          {stage && <Tag tone="slate">{stage}</Tag>}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-3">
            <Meta icon={HelpCircle}>
              <b className="font-semibold text-foreground">{test.totalQuestions ?? 0}</b> Questions
            </Meta>
            <Meta icon={Clock}>
              <b className="font-semibold text-foreground">{test.duration ?? 0}</b> min
            </Meta>
          </span>
          {(test.attemptsCount ?? 0) > 0 && (
            <Meta icon={Users}>{formatCount(test.attemptsCount ?? 0)}</Meta>
          )}
        </div>

        <div className={cn("mt-auto grid gap-2", exam ? "grid-cols-2" : "grid-cols-1")}>
          {exam && (
            <Button variant="outline" size="sm" className="h-9 rounded-xl" asChild>
              <Link
                to="/exams/$id"
                params={{ id: exam._id }}
                search={{ name: exam.name, tab: isPaper ? "pyp" : "mocks" } as never}
              >
                <Eye className="mr-1 h-4 w-4" /> View
              </Link>
            </Button>
          )}
          <Button size="sm" className={cn("h-9 rounded-xl", START_BUTTON)} onClick={onStart}>
            <PlayCircle className="mr-1 h-4 w-4" /> {isPaper ? "Attempt" : "Start Test"}
          </Button>
        </div>
      </div>
    </article>
  );
}

// ─── Typing tests ───────────────────────────────────────────────────────────

export function TypingHomeCard({ test, banner }: { test: TypingTest; banner?: CardImage }) {
  const theme = LANGUAGE_THEME[test.language] ?? LANGUAGE_THEME.en;
  // The test's own uploaded thumbnail wins; otherwise a workstation photo for
  // its language; if that fails too, the original letter tile.
  const glyphTile = <GlyphTile language={test.language} className="h-full w-full" />;
  const fallback = banner ? (
    <SmartImage
      src={banner.src}
      srcSet={banner.srcSet}
      sizes={CARD_IMAGE_SIZES}
      alt={banner.alt}
      className="h-full w-full"
      imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transform-none"
      fallback={glyphTile}
    />
  ) : (
    glyphTile
  );
  return (
    <article className={CARD}>
      <Link
        to="/typing-test/$slug"
        params={{ slug: test.slug }}
        className="block"
        tabIndex={-1}
        aria-hidden
      >
        <CardBannerImage
          image={
            test.thumbnail
              ? { src: resolveMediaUrl(test.thumbnail), alt: `${test.title} thumbnail` }
              : null
          }
          fallback={fallback}
        >
          {/* The language, tinted in its colour, with its script's first letter. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-55 mix-blend-multiply"
            style={{
              background: `linear-gradient(115deg, ${theme.accent} 0%, transparent 62%)`,
            }}
          />
          <span
            aria-hidden
            lang={test.language}
            className="absolute bottom-3 left-3 grid h-14 w-14 place-items-center rounded-2xl border border-white/35 bg-white/15 font-display text-3xl font-bold text-white shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)] backdrop-blur-md"
          >
            {GLYPH[test.language] ?? "A"}
          </span>
          <span
            aria-hidden
            className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur"
            style={{ color: theme.accent }}
          >
            {LANGUAGE_LABELS[test.language] ?? test.language}
          </span>
        </CardBannerImage>
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link
          to="/typing-test/$slug"
          params={{ slug: test.slug }}
          className="line-clamp-2 min-h-[2.75rem] font-semibold leading-snug transition-colors hover:text-primary"
          title={test.title}
          lang={test.language}
        >
          {test.title}
        </Link>

        <TypingBadges test={test} showExam={false} />

        <div className="flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-3">
            <Meta icon={Clock}>{formatDuration(test.durationSeconds)}</Meta>
            <Meta icon={Gauge}>
              <b className="font-semibold text-foreground">{test.targetWpm}</b> WPM
            </Meta>
          </span>
          <Meta icon={Users}>{formatCount(test.attemptCount)}</Meta>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" className="h-9 rounded-xl" asChild>
            <Link to="/typing-test/$slug" params={{ slug: test.slug }}>
              <Eye className="mr-1 h-4 w-4" /> Details
            </Link>
          </Button>
          <Button size="sm" className={cn("h-9 rounded-xl", START_BUTTON)} asChild>
            <Link to="/dashboard/typing-test/$slug/test" params={{ slug: test.slug }}>
              <PlayCircle className="mr-1 h-4 w-4" /> Start
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

// ─── Study material placeholder ─────────────────────────────────────────────

/**
 * Stand-in for the Study Material row while no PDFs are uploaded yet. It links
 * to the PDFs page rather than a real PDF, so it can't 404 or fail a download.
 */
export function StudyMaterialSampleCard({
  title,
  text,
  button,
}: {
  /** Admin CMS text ("home.sections"). */
  title: string;
  text: string;
  button: string;
}) {
  return (
    <article className={CARD}>
      <Link
        to="/study-material"
        className="grid aspect-[16/9] w-full place-items-center bg-primary-soft"
      >
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <FileText className="h-7 w-7" />
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link to="/study-material" className="font-semibold leading-snug hover:text-primary">
          {title}
        </Link>
        <p className="text-xs text-muted-foreground">{text}</p>
        <Button size="sm" asChild className={cn("mt-auto h-9 w-full rounded-xl", START_BUTTON)}>
          <Link to="/study-material">
            <BookOpen className="mr-1 h-4 w-4" /> {button}
          </Link>
        </Button>
      </div>
    </article>
  );
}

// ─── Current affairs ────────────────────────────────────────────────────────

export type HomeArticle = {
  _id: string;
  title: string;
  image?: string | null;
  category?: string;
  summary?: string;
  date?: string;
};

export function CurrentAffairsHomeCard({ article: a }: { article: HomeArticle }) {
  return (
    <article className={CARD}>
      <Link
        to="/current-affairs/$id"
        params={{ id: a._id }}
        className="block overflow-hidden"
        tabIndex={-1}
      >
        <ArticleImage
          image={a.image}
          alt=""
          className="aspect-[16/9] w-full [&_img]:transition-transform [&_img]:duration-300 group-hover:[&_img]:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          {a.category ? <Tag>{a.category}</Tag> : <span />}
          {a.date && (
            <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              {format(new Date(a.date), "d MMM yyyy")}
            </span>
          )}
        </div>
        <Link
          to="/current-affairs/$id"
          params={{ id: a._id }}
          className="line-clamp-2 font-semibold leading-snug transition-colors hover:text-primary"
          title={a.title}
        >
          {a.title}
        </Link>
        {a.summary && <p className="line-clamp-2 text-sm text-muted-foreground">{a.summary}</p>}
        <Button variant="outline" size="sm" asChild className="mt-auto h-9 w-full rounded-xl">
          <Link to="/current-affairs/$id" params={{ id: a._id }}>
            <BookOpen className="mr-1 h-4 w-4" /> Read article
          </Link>
        </Button>
      </div>
    </article>
  );
}
