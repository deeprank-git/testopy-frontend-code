import { Link } from "@tanstack/react-router";
import { Clock, FileText, Gauge, Play, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/brand/SmartImage";
import { resolveMediaUrl } from "@/services/mediaService";
import {
  LANGUAGE_GLYPHS,
  LANGUAGE_LABELS,
  LAYOUT_LABELS,
  formatDuration,
  type Language,
  type TypingTest,
} from "@/lib/typing/types";
import { formatCount } from "@/lib/study-material";
import { cn } from "@/lib/utils";

// One visual identity per language, shared by every typing surface.
export const LANGUAGE_THEME: Record<
  Language,
  { tile: string; ink: string; soft: string; accent: string }
> = {
  en: {
    tile: "from-[#2563eb] to-[#4f7cf6]",
    ink: "text-brand-blue",
    soft: "bg-brand-blue/8",
    accent: "#2563eb",
  },
  hi: {
    tile: "from-[#7c3aed] to-[#a78bfa]",
    ink: "text-brand-violet",
    soft: "bg-brand-violet/8",
    accent: "#7c3aed",
  },
  bn: {
    tile: "from-[#059669] to-[#34d399]",
    ink: "text-[#0f8f5c]",
    soft: "bg-brand-green/8",
    accent: "#16b978",
  },
};

export function GlyphTile({ language, className }: { language: Language; className?: string }) {
  const theme = LANGUAGE_THEME[language] ?? LANGUAGE_THEME.en;
  return (
    <div
      className={cn(
        "@container relative grid place-items-center overflow-hidden bg-linear-to-br text-white",
        theme.tile,
        className,
      )}
      aria-hidden
    >
      <div className="absolute inset-0 bg-grid opacity-[0.12] invert" />
      <span
        className="relative font-display text-[clamp(1.1rem,42cqw,3rem)] font-black leading-none drop-shadow-sm"
        lang={language}
      >
        {LANGUAGE_GLYPHS[language]}
      </span>
    </div>
  );
}

export function TypingThumb({
  test,
  className,
}: {
  test: Pick<TypingTest, "thumbnail" | "language" | "title">;
  className?: string;
}) {
  return (
    <SmartImage
      src={test.thumbnail ? resolveMediaUrl(test.thumbnail) : null}
      alt=""
      className={className}
      fallback={<GlyphTile language={test.language} className="h-full w-full" />}
    />
  );
}

// Phones: small thumbnail beside the title. Wider: thumbnail on top, for a grid.
// Shared with the loading placeholder.
const CARD =
  "grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 rounded-3xl border border-border bg-card p-4 sm:flex sm:flex-col sm:items-stretch";
const THUMB = "aspect-video w-full rounded-xl sm:rounded-2xl";

/** Cover for a test without a thumbnail: its script's first letter over faint keys. */
function TypingCover({ language }: { language: Language }) {
  const theme = LANGUAGE_THEME[language] ?? LANGUAGE_THEME.en;
  return (
    <div
      className={cn(
        "relative grid h-full w-full place-items-center overflow-hidden bg-linear-to-br text-white",
        theme.tile,
      )}
    >
      <div className="absolute inset-0 flex flex-col justify-center gap-[6%] opacity-[0.16]">
        {[10, 9, 8].map((keys) => (
          <div key={keys} className="flex justify-center gap-[2%]">
            {Array.from({ length: keys }, (_, i) => (
              <span key={i} className="aspect-square w-[8%] rounded-[22%] bg-white" />
            ))}
          </div>
        ))}
      </div>
      <span
        className="relative font-display text-3xl font-black leading-none drop-shadow-md sm:text-6xl"
        lang={language}
      >
        {LANGUAGE_GLYPHS[language]}
      </span>
    </div>
  );
}

/** One card of the typing test list. */
export function TypingTestCard({ test }: { test: TypingTest }) {
  const stats = [
    { icon: Clock, text: formatDuration(test.durationSeconds) },
    { icon: Gauge, text: `${test.targetWpm} WPM target` },
    { icon: FileText, text: `${test.wordCount} words` },
    ...(test.attemptCount > 0
      ? [
          {
            icon: Users,
            text: `${formatCount(test.attemptCount)} ${test.attemptCount === 1 ? "attempt" : "attempts"}`,
          },
        ]
      : []),
  ];
  return (
    <article className={cn(CARD, "transition hover:border-primary/30 hover:shadow-elevate")}>
      <Link
        to="/typing-test/$slug"
        params={{ slug: test.slug }}
        className="block"
        tabIndex={-1}
        aria-hidden
      >
        <SmartImage
          src={test.thumbnail ? resolveMediaUrl(test.thumbnail) : null}
          alt=""
          className={THUMB}
          fallback={<TypingCover language={test.language} />}
        />
      </Link>

      <div className="min-w-0">
        {(test.examName || test.isFeatured) && (
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-primary">
            {test.examName && <span className="truncate">{test.examName}</span>}
            {test.isFeatured && (
              <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
                <Star className="h-3 w-3 fill-brand-amber text-brand-amber" /> Featured
              </span>
            )}
          </div>
        )}
        <h2 className="font-display text-base font-bold leading-snug lg:text-lg">
          <Link
            to="/typing-test/$slug"
            params={{ slug: test.slug }}
            className="-mt-2 line-clamp-3 pt-2 hover:text-primary"
            title={test.title}
            lang={test.language}
          >
            {test.title}
          </Link>
        </h2>
      </div>

      <div className="col-span-2 min-w-0 space-y-2 text-sm">
        <p className="text-muted-foreground">
          <span lang={test.language}>{LANGUAGE_LABELS[test.language]}</span>
          {" · "}
          {LAYOUT_LABELS[test.keyboardLayout]}
          {" · "}
          <span className="capitalize">{test.difficulty}</span>
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 font-medium tabular">
          {stats.map(({ icon: Icon, text }) => (
            <li key={text} className="inline-flex items-center gap-1.5">
              <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden /> {text}
            </li>
          ))}
        </ul>
      </div>

      <div className="col-span-2 flex items-center gap-2 sm:mt-auto sm:pt-1">
        <Button size="sm" className="rounded-full px-4" asChild>
          <Link
            to="/dashboard/typing-test/$slug/test"
            params={{ slug: test.slug }}
            aria-label={`Start test: ${test.title}`}
          >
            <Play className="mr-1 h-4 w-4" /> Start test
          </Link>
        </Button>
        <Button variant="ghost" size="sm" className="rounded-full" asChild>
          <Link
            to="/typing-test/$slug"
            params={{ slug: test.slug }}
            aria-label={`Details: ${test.title}`}
          >
            Details
          </Link>
        </Button>
      </div>
    </article>
  );
}

/** Loading placeholder with the same shape as a TypingTestCard. */
export function TypingTestCardSkeleton() {
  return (
    <div className={CARD} aria-hidden>
      <Skeleton className={THUMB} />
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-5 w-4/5" />
      </div>
      <div className="col-span-2 space-y-2">
        <Skeleton className="h-4 w-48 max-w-full" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <Skeleton className="col-span-2 h-8 w-28 rounded-full" />
    </div>
  );
}
