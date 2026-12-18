// Preview helpers for the listing pages (see previews.tsx): each page's real
// heading, its search box hint, and every empty state it can show. The live
// lists themselves are left out.
import type { ReactNode } from "react";
import { format } from "date-fns";
import { CalendarDays, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  CurrentAffairsEmpty,
  CurrentAffairsHeading,
  ExamInfoHeading,
  ExamsEmpty,
  ExamsHeading,
  StudyMaterialEmpty,
  StudyMaterialHeading,
  TypingEmpty,
  TypingHeading,
} from "@/components/site/listings/ListingCopy";
import type {
  listingsCurrentAffairs,
  listingsExamInfo,
  listingsExams,
  listingsStudyMaterial,
  listingsTypingTest,
} from "@/lib/cms/sections/listings";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";

const noop = () => {};

function SearchHint({ text, dark }: { text: string; dark?: boolean }) {
  return (
    <div
      className={cn(
        "mt-6 flex h-12 max-w-md items-center gap-3 rounded-2xl border px-4 text-sm",
        dark
          ? "border-white/10 bg-white/5 text-white/40"
          : "border-border bg-card text-muted-foreground",
      )}
    >
      <Search className="h-4 w-4 shrink-0" />
      <span className="truncate">{text}</span>
    </div>
  );
}

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="eyebrow mb-2 text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function Stack({ children }: { children: ReactNode }) {
  return <div className="space-y-8">{children}</div>;
}

export function ExamsPreview({ content: c }: { content: SectionContent<typeof listingsExams> }) {
  return (
    <Stack>
      <div className="bg-hero-radial rounded-2xl p-6">
        <ExamsHeading content={c} />
        <SearchHint text={c.searchPlaceholder} />
      </div>
      <Labelled label="Featured exams heading">
        <div className="text-sm font-semibold">{c.featuredTitle}</div>
      </Labelled>
      <Labelled label="When a search finds nothing">
        <ExamsEmpty content={c} none={false} searching />
      </Labelled>
      <Labelled label="When a category has no exams">
        <ExamsEmpty content={c} none searching={false} />
      </Labelled>
    </Stack>
  );
}

export function CurrentAffairsPreview({
  content: c,
}: {
  content: SectionContent<typeof listingsCurrentAffairs>;
}) {
  return (
    <Stack>
      <div className="border-b-2 border-foreground pb-6">
        <CurrentAffairsHeading content={c} date={format(new Date(), "EEEE, d MMMM yyyy")} />
        <SearchHint text={c.searchPlaceholder} />
      </div>
      <Labelled label="When nothing matches">
        <CurrentAffairsEmpty content={c} saved={false} />
      </Labelled>
      <Labelled label="Saved stories, none yet">
        <CurrentAffairsEmpty content={c} saved />
      </Labelled>
    </Stack>
  );
}

export function StudyMaterialPreview({
  content: c,
}: {
  content: SectionContent<typeof listingsStudyMaterial>;
}) {
  return (
    <Stack>
      <section className="rounded-[32px] border border-border bg-card px-6 py-10">
        <StudyMaterialHeading content={c} />
        <SearchHint text={c.searchPlaceholder} />
      </section>
      <Labelled label="When nothing matches">
        <StudyMaterialEmpty content={c} onClear={noop} />
      </Labelled>
    </Stack>
  );
}

export function TypingTestPreview({
  content: c,
}: {
  content: SectionContent<typeof listingsTypingTest>;
}) {
  return (
    <Stack>
      <section className="surface-ink rounded-[32px] px-6 py-10">
        <TypingHeading content={c} />
        <SearchHint text={c.searchPlaceholder} dark />
      </section>
      <Labelled label="When a search or language filter finds nothing">
        <TypingEmpty content={c} onShowAll={noop} />
      </Labelled>
    </Stack>
  );
}

export function ExamInfoPreview({
  content: c,
}: {
  content: SectionContent<typeof listingsExamInfo>;
}) {
  return (
    <Stack>
      <section className="bg-hero-radial rounded-2xl px-6 pb-8 pt-1">
        <ExamInfoHeading content={c} />
      </section>
      <Labelled label="When there are no alerts">
        <Card className="p-5">
          <h2 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-primary" /> {c.upcomingTitle}
          </h2>
          <p className="text-sm text-muted-foreground py-6 text-center">{c.emptyText}</p>
        </Card>
      </Labelled>
    </Stack>
  );
}
