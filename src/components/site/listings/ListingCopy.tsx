// The CMS-editable parts of the listing pages (admin CMS "listings.*"): each
// page's heading and empty state. The routes and the admin previews both
// render these, so the preview shows exactly what the page shows.
import { Link } from "@tanstack/react-router";
import { FileText, Keyboard, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { splitScripts } from "@/lib/cms/script-lang";
import type {
  listingsCurrentAffairs,
  listingsExamInfo,
  listingsExams,
  listingsStudyMaterial,
  listingsTypingTest,
} from "@/lib/cms/sections/listings";
import type { SectionContent } from "@/lib/cms/types";

type Exams = SectionContent<typeof listingsExams>;
type CurrentAffairs = SectionContent<typeof listingsCurrentAffairs>;
type StudyMaterial = SectionContent<typeof listingsStudyMaterial>;
type TypingTest = SectionContent<typeof listingsTypingTest>;
type ExamInfo = SectionContent<typeof listingsExamInfo>;

// ─── Exams ──────────────────────────────────────────────────────────────────

export function ExamsHeading({ content: c }: { content: Exams }) {
  return (
    <div>
      <div className="eyebrow text-primary">{c.eyebrow}</div>
      <h1 className="type-display-lg mt-3">
        {c.titleBefore} <span className="text-gradient-primary">{c.titleHighlight}</span>
      </h1>
      <p className="mt-4 max-w-xl text-muted-foreground md:text-lg">{c.subtitle}</p>
    </div>
  );
}

/** `none`: the category has no exams at all (rather than none matching). */
export function ExamsEmpty({
  content: c,
  none,
  searching,
}: {
  content: Exams;
  none: boolean;
  searching: boolean;
}) {
  return (
    <div className="mt-6 grid place-items-center rounded-3xl border border-dashed border-border bg-card px-6 py-16 text-center">
      <Search className="h-8 w-8 text-muted-foreground/50" />
      <p className="mt-3 font-display text-lg font-semibold">
        {none ? c.emptyNone : c.emptyNoMatch}
      </p>
      {searching && <p className="mt-1 text-sm text-muted-foreground">{c.emptySearchTip}</p>}
    </div>
  );
}

// ─── Current Affairs ────────────────────────────────────────────────────────

/** `date`: today's date line above the headline. */
export function CurrentAffairsHeading({
  content: c,
  date,
}: {
  content: CurrentAffairs;
  date: string;
}) {
  return (
    <div>
      <div className="eyebrow text-primary">{date}</div>
      <h1 className="type-display-xl mt-3">{c.title}</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">{c.subtitle}</p>
    </div>
  );
}

export function CurrentAffairsEmpty({
  content: c,
  saved,
}: {
  content: CurrentAffairs;
  saved: boolean;
}) {
  return (
    <div className="mt-6 grid place-items-center rounded-3xl border border-dashed border-border px-6 py-16 text-center">
      <p className="font-display text-lg font-semibold">
        {saved ? c.savedEmptyTitle : c.emptyTitle}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{saved ? c.savedEmptyText : c.emptyText}</p>
    </div>
  );
}

// ─── Study Material ─────────────────────────────────────────────────────────

export function StudyMaterialHeading({ content: c }: { content: StudyMaterial }) {
  return (
    <div>
      <div className="eyebrow text-brand-green">{c.eyebrow}</div>
      <h1 className="type-display-lg mt-3">{c.title}</h1>
      <p className="mt-3 max-w-lg text-muted-foreground">{c.subtitle}</p>
    </div>
  );
}

export function StudyMaterialEmpty({
  content: c,
  onClear,
}: {
  content: StudyMaterial;
  onClear: () => void;
}) {
  return (
    <Card className="flex flex-col items-center p-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-muted">
        <FileText className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="mt-4 font-semibold">{c.emptyTitle}</p>
      <p className="mt-1 text-sm text-muted-foreground">{c.emptyText}</p>
      <Button variant="outline" className="mt-4" onClick={onClear}>
        {c.clearLabel}
      </Button>
    </Card>
  );
}

// ─── Typing Test ────────────────────────────────────────────────────────────

/** White text: sits on the page's dark hero. */
export function TypingHeading({ content: c }: { content: TypingTest }) {
  return (
    <>
      <div className="eyebrow text-brand-lime">{c.eyebrow}</div>
      <h1 className="type-display-lg mt-3 text-white">
        {c.title}
        <span className="animate-caret text-brand-lime">_</span>
      </h1>
      <p className="mt-4 max-w-md text-white/60">
        {splitScripts(c.subtitle).map((p, i) =>
          p.lang ? (
            <span key={i} lang={p.lang}>
              {p.text}
            </span>
          ) : (
            p.text
          ),
        )}
      </p>
    </>
  );
}

/** `onShowAll`: shown only when a search or language filter is on. */
export function TypingEmpty({
  content: c,
  onShowAll,
}: {
  content: TypingTest;
  onShowAll?: () => void;
}) {
  return (
    <Card className="flex flex-col items-center p-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-muted">
        <Keyboard className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="mt-4 font-semibold">{c.emptyTitle}</p>
      <p className="mt-1 text-sm text-muted-foreground">{c.emptyText}</p>
      {onShowAll && (
        <Button variant="outline" className="mt-4" onClick={onShowAll}>
          {c.showAllLabel}
        </Button>
      )}
    </Card>
  );
}

// ─── Exam Alerts ────────────────────────────────────────────────────────────

export function ExamInfoHeading({ content: c }: { content: ExamInfo }) {
  return (
    <div className="mt-6 max-w-2xl">
      <h1 className="text-3xl md:text-4xl font-display font-extrabold">{c.title}</h1>
      <p className="mt-2 text-muted-foreground">{c.subtitle}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button asChild>
          <Link to="/exams" search={{ q: undefined }}>
            {c.browseLabel}
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/dashboard/exam-alerts">{c.alertsLabel}</Link>
        </Button>
      </div>
    </div>
  );
}
