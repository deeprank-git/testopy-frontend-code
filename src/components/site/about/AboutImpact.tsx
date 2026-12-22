import { CountUp } from "@/components/brand/motion";
import { useSiteStats } from "@/hooks/use-site-stats";
import { useSiteContent } from "@/lib/cms/query";
import { aboutImpact } from "@/lib/cms/sections/about";
import type { SectionContent } from "@/lib/cms/types";
import type { SiteStats } from "@/services/statsService";
import { cn } from "@/lib/utils";
import { CONTAINER } from "./layout";

// The live numbers strip. Every number is counted live by the backend
// (GET /api/stats); nothing is hardcoded. The labels are admin CMS
// "about.impact", a fixed list paired with STAT_VALUES by slot.

const STAT_VALUES: ((s: SiteStats) => number)[] = [
  (s) => s.exams,
  (s) => s.tests,
  (s) => s.testsTaken,
  (s) => s.currentAffairs.total,
  (s) => s.students,
];

export function AboutImpact() {
  return <AboutImpactView content={useSiteContent(aboutImpact)} />;
}

export function AboutImpactView({ content: c }: { content: SectionContent<typeof aboutImpact> }) {
  const { data: stats, isLoading } = useSiteStats();
  if (!isLoading && !stats) return null;
  const items = stats ? c.stats.map((s) => ({ v: STAT_VALUES[s.slot](stats), l: s.label })) : null;
  const count = items?.length ?? c.stats.length;

  return (
    <section aria-labelledby="impact-heading" className="border-y border-border bg-card">
      <h2 id="impact-heading" className="sr-only">
        Testopy in numbers
      </h2>
      <dl className={cn(CONTAINER, "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5")}>
        {(items ?? Array.from({ length: count }, () => null)).map((s, i) => (
          <div
            key={s?.l ?? i}
            className={cn(
              "flex flex-col-reverse justify-end px-3 py-6 sm:px-6 sm:py-9 lg:py-11",
              i > 0 && "lg:border-l lg:border-border",
              i === 4 && "col-span-2 sm:col-span-1",
            )}
          >
            <dt className="mt-1.5 text-sm text-muted-foreground">
              {s ? s.l : <span className="block h-4 w-28 animate-pulse rounded bg-muted" />}
            </dt>
            <dd className="text-3xl font-bold tracking-tight text-foreground tabular-nums md:text-[2.5rem] md:leading-none">
              {s ? (
                <CountUp value={s.v} />
              ) : (
                <span className="block h-9 w-20 animate-pulse rounded-lg bg-muted" />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
