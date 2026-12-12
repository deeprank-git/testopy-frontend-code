import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Clock,
  Eye,
  FileText,
  Gauge,
  HelpCircle,
  PlayCircle,
  Tag,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArticleImage } from "@/components/site/ArticleImage";
import { ExamIcon } from "@/components/site/ExamIcon";
import { TypingBadges } from "@/components/site/typing/TypingBadges";
import { TypingThumb } from "@/components/site/typing/TypingTestCard";
import * as mediaService from "@/services/mediaService";
import { formatCount } from "@/lib/pdfs";
import { formatDuration, type TypingTest } from "@/lib/typing/types";

// Home-page card rows: a few cards in the PdfCard style (banner, title, chips,
// meta row, two actions), always followed by an "Explore all" card.

const CHIP_TONES = {
  blue: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
};

function Chip({ tone, children }: { tone: keyof typeof CHIP_TONES; children: ReactNode }) {
  return (
    <span
      className={`inline-flex max-w-44 items-center gap-1 truncate rounded-full px-2 py-0.5 text-[11px] font-medium ${CHIP_TONES[tone]}`}
    >
      <Tag className="h-3 w-3 shrink-0" />
      <span className="truncate">{children}</span>
    </span>
  );
}

function MetaRow({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border pb-3 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1">{left}</span>
      {right && <span className="inline-flex items-center gap-1">{right}</span>}
    </div>
  );
}

const PRIMARY_BUTTON = "bg-emerald-600 text-white hover:bg-emerald-700";

// ─── Row ────────────────────────────────────────────────────────────────────

type ExploreTo = "/exams" | "/typing" | "/dashboard/mock-tests" | "/current-affairs" | "/pdfs";

/** Section heading, then the cards and an "Explore all" card in one row of 4. */
export function HomeCardRow({
  title,
  explore,
  children,
}: {
  title: string;
  explore: { to: ExploreTo; title: string; subtitle: string; icon: LucideIcon };
  children: ReactNode;
}) {
  const Icon = explore.icon;
  return (
    <section className="container mx-auto px-4 lg:px-6 pb-14">
      <div className="mb-6 flex items-end justify-between">
        <h2 className="text-2xl md:text-3xl font-display font-bold">{title}</h2>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {children}
        <Link to={explore.to} className="group">
          <Card className="h-full min-h-64 p-6 flex flex-col items-center justify-center gap-4 text-center border-dashed border-primary/40 bg-linear-to-br from-primary/10 via-primary/5 to-transparent hover:border-primary hover:shadow-elevate transition">
            <span className="h-14 w-14 grid place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg transition duration-300 group-hover:scale-110">
              <Icon className="h-7 w-7" />
            </span>
            <div>
              <div className="font-display font-semibold text-lg">{explore.title}</div>
              <p className="mt-1 text-sm text-muted-foreground">{explore.subtitle}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
              View all <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </span>
          </Card>
        </Link>
      </div>
    </section>
  );
}

// ─── Exams ──────────────────────────────────────────────────────────────────

export type HomeExam = {
  _id: string;
  name?: string;
  image?: string;
  description?: string;
  isPaid?: boolean;
  totalTests?: number;
  updatedAt?: string;
  createdAt?: string;
  category?: { _id?: string; name?: string } | string;
};

function examLinkProps(s: HomeExam, categoryName: string) {
  return {
    to: "/exams/$id" as const,
    params: { id: s._id },
    search: {
      name: s.name,
      category: categoryName,
      image: s.image || undefined,
      description: s.description || undefined,
    },
  };
}

// Exam images are mostly logos, so they're shown whole (object-contain) on a
// soft gradient rather than cropped.
function ExamBanner({ exam }: { exam?: HomeExam }) {
  const [errored, setErrored] = useState(false);
  const logoUrl = exam?.image && !errored ? mediaService.resolveMediaUrl(exam.image) : undefined;
  return (
    <div className="aspect-video w-full grid place-items-center overflow-hidden bg-linear-to-br from-primary/15 via-primary/5 to-muted">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={exam?.name ?? ""}
          loading="lazy"
          onError={() => setErrored(true)}
          className="h-full w-full object-contain p-6 transition-transform duration-300 group-hover:scale-[1.04]"
        />
      ) : (
        <ExamIcon name={exam?.name ?? "?"} className="h-20 w-20 text-2xl" />
      )}
    </div>
  );
}

export function ExamCard({ series: s, categoryName }: { series: HomeExam; categoryName: string }) {
  const linkProps = examLinkProps(s, categoryName);
  const totalTests = Number(s.totalTests) || 0;
  const updated = s.updatedAt ?? s.createdAt;

  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-elevate">
      <Link {...linkProps} className="block">
        <ExamBanner exam={s} />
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
          {categoryName && <Chip tone="blue">{categoryName}</Chip>}
          {/* Everything is free for now (no payments), whatever isPaid says. */}
          <Chip tone="emerald">Free</Chip>
        </div>

        <MetaRow
          left={
            <>
              <FileText className="h-3.5 w-3.5" />
              {totalTests > 0 ? `${totalTests} Tests` : "Mock tests & PYQs"}
            </>
          }
          right={
            updated && (
              <>
                <CalendarDays className="h-3.5 w-3.5" />
                {format(new Date(updated), "MMM d, yyyy")}
              </>
            )
          }
        />

        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          <Button variant="outline" size="sm" asChild>
            <Link {...linkProps}>
              <Eye className="mr-1 h-4 w-4" /> View
            </Link>
          </Button>
          <Button size="sm" asChild className={PRIMARY_BUTTON}>
            <Link {...linkProps}>
              <PlayCircle className="mr-1 h-4 w-4" /> Practice
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ─── Typing tests ───────────────────────────────────────────────────────────

export function TypingHomeCard({ test }: { test: TypingTest }) {
  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-elevate">
      <Link to="/typing/$slug" params={{ slug: test.slug }} className="block overflow-hidden">
        <TypingThumb
          test={test}
          className="aspect-video w-full transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <Link
          to="/typing/$slug"
          params={{ slug: test.slug }}
          className="line-clamp-2 font-semibold leading-snug hover:text-primary"
          title={test.title}
          lang={test.language}
        >
          {test.title}
        </Link>

        <TypingBadges test={test} showExam={false} />

        <MetaRow
          left={
            <>
              <Clock className="h-3.5 w-3.5" /> {formatDuration(test.durationSeconds)}
              <Gauge className="ml-2 h-3.5 w-3.5" /> {test.targetWpm} WPM
            </>
          }
          right={
            <>
              <Users className="h-3.5 w-3.5" /> {formatCount(test.attemptCount)}
            </>
          }
        />

        <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
          <Button variant="outline" size="sm" asChild>
            <Link to="/typing/$slug" params={{ slug: test.slug }}>
              <Eye className="mr-1 h-4 w-4" /> Details
            </Link>
          </Button>
          <Button size="sm" asChild className={PRIMARY_BUTTON}>
            <Link to="/dashboard/typing/$slug/test" params={{ slug: test.slug }}>
              <PlayCircle className="mr-1 h-4 w-4" /> Start
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ─── Mock tests ─────────────────────────────────────────────────────────────

export type HomeMockTest = {
  _id: string;
  title: string;
  totalQuestions?: number;
  duration?: number;
  attemptsCount?: number;
  isPaid?: boolean;
};

/** A mock test, bannered with its exam's logo. */
export function MockTestHomeCard({
  test,
  exam,
  onStart,
}: {
  test: HomeMockTest;
  exam?: HomeExam;
  onStart: () => void;
}) {
  const categoryName = exam && typeof exam.category === "object" ? (exam.category?.name ?? "") : "";
  const banner = <ExamBanner exam={exam} />;

  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-elevate">
      {exam ? (
        <Link {...examLinkProps(exam, categoryName)} className="block">
          {banner}
        </Link>
      ) : (
        banner
      )}

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <button
          type="button"
          onClick={onStart}
          className="line-clamp-2 text-left font-semibold leading-snug hover:text-primary"
          title={test.title}
        >
          {test.title}
        </button>

        <div className="flex flex-wrap gap-1.5">
          {exam?.name && <Chip tone="blue">{exam.name}</Chip>}
          {/* Everything is free for now (no payments), whatever isPaid says. */}
          <Chip tone="emerald">Free</Chip>
        </div>

        <MetaRow
          left={
            <>
              <HelpCircle className="h-3.5 w-3.5" /> {test.totalQuestions ?? 0} Qs
              <Clock className="ml-2 h-3.5 w-3.5" /> {test.duration ?? 0} min
            </>
          }
          right={
            <>
              <Users className="h-3.5 w-3.5" /> {formatCount(test.attemptsCount ?? 0)}
            </>
          }
        />

        <div className={`mt-auto grid gap-2 pt-1 ${exam ? "grid-cols-2" : "grid-cols-1"}`}>
          {exam && (
            <Button variant="outline" size="sm" asChild>
              <Link {...examLinkProps(exam, categoryName)}>
                <Eye className="mr-1 h-4 w-4" /> View
              </Link>
            </Button>
          )}
          <Button size="sm" className={PRIMARY_BUTTON} onClick={onStart}>
            <PlayCircle className="mr-1 h-4 w-4" /> Start Test
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ─── Study material placeholder ─────────────────────────────────────────────

/**
 * Stand-in for the Study Material row while no PDFs are uploaded yet. It links
 * to the PDFs page rather than a real PDF, so it can't 404 or fail a download.
 */
export function StudyMaterialSampleCard() {
  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-elevate">
      <Link to="/pdfs" className="block">
        <div className="aspect-video w-full grid place-items-center bg-linear-to-br from-primary/15 via-primary/5 to-muted">
          <span className="h-16 w-16 grid place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg transition duration-300 group-hover:scale-110">
            <FileText className="h-8 w-8" />
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <Link to="/pdfs" className="line-clamp-2 font-semibold leading-snug hover:text-primary">
          Previous Year Papers &amp; Notes
        </Link>

        <div className="flex flex-wrap gap-1.5">
          <Chip tone="blue">All Exams</Chip>
          <Chip tone="emerald">Free</Chip>
        </div>

        <MetaRow
          left={
            <>
              <CalendarDays className="h-3.5 w-3.5" /> Coming soon
            </>
          }
        />

        <div className="mt-auto pt-1">
          <Button size="sm" asChild className={`w-full ${PRIMARY_BUTTON}`}>
            <Link to="/pdfs">
              <BookOpen className="mr-1 h-4 w-4" /> Browse study material
            </Link>
          </Button>
        </div>
      </div>
    </Card>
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
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-elevate">
      <Link to="/current-affairs/$id" params={{ id: a._id }} className="block">
        <ArticleImage
          image={a.image}
          alt={a.title}
          className="aspect-video w-full [&_img]:transition-transform [&_img]:duration-300 group-hover:[&_img]:scale-[1.04]"
        />
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <Link
          to="/current-affairs/$id"
          params={{ id: a._id }}
          className="line-clamp-2 font-semibold leading-snug hover:text-primary"
          title={a.title}
        >
          {a.title}
        </Link>

        {a.category && (
          <div className="flex flex-wrap gap-1.5">
            <Chip tone="blue">{a.category}</Chip>
          </div>
        )}

        {a.summary && <p className="line-clamp-2 text-sm text-muted-foreground">{a.summary}</p>}

        <MetaRow
          left={
            a.date && (
              <>
                <CalendarDays className="h-3.5 w-3.5" />
                {format(new Date(a.date), "MMM d, yyyy")}
              </>
            )
          }
        />

        <div className="mt-auto pt-1">
          <Button variant="outline" size="sm" asChild className="w-full">
            <Link to="/current-affairs/$id" params={{ id: a._id }}>
              <BookOpen className="mr-1 h-4 w-4" /> Read article
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
