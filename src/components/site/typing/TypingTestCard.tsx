import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, FileText, Gauge, Play, Star, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SmartImage } from "@/components/brand/SmartImage";
import { TypingBadges } from "@/components/site/typing/TypingBadges";
import { resolveMediaUrl } from "@/services/mediaService";
import {
  LANGUAGE_GLYPHS,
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

export function TypingTestCard({ test }: { test: TypingTest }) {
  const theme = LANGUAGE_THEME[test.language] ?? LANGUAGE_THEME.en;
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card transition hover:border-primary/30 hover:shadow-elevate sm:flex-row">
      <Link
        to="/typing-test/$slug"
        params={{ slug: test.slug }}
        className="relative block shrink-0 sm:w-40"
      >
        <TypingThumb test={test} className="aspect-[16/8] h-full w-full sm:aspect-auto" />
        {test.isFeatured && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink shadow">
            <Star className="h-3 w-3 fill-brand-amber text-brand-amber" /> Featured
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-5">
        <TypingBadges test={test} />
        <Link
          to="/typing-test/$slug"
          params={{ slug: test.slug }}
          className="mt-3 font-display text-lg font-bold leading-snug line-clamp-2 hover:text-primary"
          title={test.title}
          lang={test.language}
        >
          {test.title}
        </Link>
        {test.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground" lang={test.language}>
            {test.description}
          </p>
        )}

        <dl className="mt-4 grid grid-cols-4 gap-2">
          {[
            { icon: Gauge, v: test.targetWpm, l: "WPM" },
            { icon: Clock, v: formatDuration(test.durationSeconds), l: "Time" },
            { icon: FileText, v: test.wordCount, l: "Words" },
            { icon: Users, v: formatCount(test.attemptCount), l: "Attempts" },
          ].map(({ icon: Icon, v, l }) => (
            <div key={l} className={cn("rounded-xl px-2.5 py-2", theme.soft)}>
              <dt className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                <Icon className="h-3 w-3" /> {l}
              </dt>
              <dd className="mt-0.5 font-display text-sm font-bold tabular">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto flex items-center gap-2 pt-5">
          <Button size="sm" className="rounded-full px-4" asChild>
            <Link to="/dashboard/typing-test/$slug/test" params={{ slug: test.slug }}>
              <Play className="mr-1 h-4 w-4" /> Start test
            </Link>
          </Button>
          <Button variant="ghost" size="sm" className="group/d rounded-full" asChild>
            <Link to="/typing-test/$slug" params={{ slug: test.slug }}>
              Details{" "}
              <ArrowRight className="ml-1 h-3.5 w-3.5 transition group-hover/d:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
