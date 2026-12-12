import { Link } from "@tanstack/react-router";
import { Clock, FileText, Gauge, Play, Star, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TypingBadges } from "@/components/site/typing/TypingBadges";
import { resolveMediaUrl } from "@/services/mediaService";
import { LANGUAGE_GLYPHS, formatDuration, type TypingTest } from "@/lib/typing/types";
import { formatCount } from "@/lib/pdfs";

const TILE_GRADIENT = {
  en: "from-sky-500 to-indigo-600",
  hi: "from-orange-500 to-rose-600",
  bn: "from-emerald-500 to-teal-600",
};

export function TypingThumb({
  test,
  className,
}: {
  test: Pick<TypingTest, "thumbnail" | "language" | "title">;
  className?: string;
}) {
  if (test.thumbnail) {
    return (
      <img
        src={resolveMediaUrl(test.thumbnail)}
        alt=""
        loading="lazy"
        className={`object-cover ${className ?? ""}`}
      />
    );
  }
  return (
    <div
      className={`grid place-items-center bg-gradient-to-br text-white ${TILE_GRADIENT[test.language] ?? TILE_GRADIENT.en} ${className ?? ""}`}
      aria-hidden
    >
      <span className="text-5xl font-black drop-shadow-sm" lang={test.language}>
        {LANGUAGE_GLYPHS[test.language]}
      </span>
    </div>
  );
}

export function TypingTestCard({ test }: { test: TypingTest }) {
  return (
    <Card className="group flex flex-col overflow-hidden p-0 transition-shadow hover:shadow-md sm:flex-row">
      <Link
        to="/typing/$slug"
        params={{ slug: test.slug }}
        className="relative block shrink-0 sm:w-44"
      >
        <TypingThumb
          test={test}
          className="aspect-[16/9] h-full w-full sm:aspect-auto sm:min-h-full"
        />
        {test.isFeatured && (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
            <Star className="h-3 w-3" /> Featured
          </span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-4">
        <TypingBadges test={test} />
        <Link
          to="/typing/$slug"
          params={{ slug: test.slug }}
          className="line-clamp-2 font-semibold leading-snug hover:text-primary"
          title={test.title}
          lang={test.language}
        >
          {test.title}
        </Link>
        {test.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground" lang={test.language}>
            {test.description}
          </p>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {formatDuration(test.durationSeconds)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Gauge className="h-3.5 w-3.5" /> Target {test.targetWpm} WPM
          </span>
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3.5 w-3.5" /> {test.wordCount} words
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" /> {formatCount(test.attemptCount)} attempts
          </span>
        </div>

        <div className="mt-auto flex gap-2 pt-1">
          <Button variant="outline" size="sm" asChild>
            <Link to="/typing/$slug" params={{ slug: test.slug }}>
              Details
            </Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/dashboard/typing/$slug/test" params={{ slug: test.slug }}>
              <Play className="mr-1 h-4 w-4" /> Start test
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
