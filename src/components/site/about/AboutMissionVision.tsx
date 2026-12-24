import { Reveal } from "@/components/brand/motion";
import { useSiteContent } from "@/lib/cms/query";
import { aboutMissionVision } from "@/lib/cms/sections/about";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";
import { CONTAINER, EYEBROW } from "./layout";

// Mission and vision cards. Text: admin CMS "about.missionVision".

export function AboutMissionVision() {
  return <AboutMissionVisionView content={useSiteContent(aboutMissionVision)} />;
}

export function AboutMissionVisionView({
  content: c,
}: {
  content: SectionContent<typeof aboutMissionVision>;
}) {
  return (
    <section aria-label="Mission and vision" className={cn(CONTAINER, "pb-20 lg:pb-28")}>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
        <Reveal className="h-full">
          <article className="flex h-full flex-col rounded-[22px] border border-border bg-card p-8 shadow-card lg:p-10">
            <p className={EYEBROW}>{c.missionTitle}</p>
            <p className="mt-6 text-pretty text-xl font-semibold leading-snug tracking-tight text-foreground lg:text-2xl">
              {c.missionText}
            </p>
          </article>
        </Reveal>
        <Reveal delay={0.08} className="h-full">
          <article className="surface-ink relative flex h-full flex-col overflow-hidden rounded-[22px] p-8 lg:p-10">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/15"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-4 -top-4 h-32 w-32 rounded-full border border-white/10"
            />
            <p className="eyebrow relative text-white/80">{c.visionTitle}</p>
            <p className="relative mt-6 text-pretty text-xl font-semibold leading-snug tracking-tight text-white lg:text-2xl">
              {c.visionText}
            </p>
          </article>
        </Reveal>
      </div>
    </section>
  );
}
