import { BarChart3, BellRing, BookOpenText, Target, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/brand/motion";
import { useSiteContent } from "@/lib/cms/query";
import { aboutFeatures } from "@/lib/cms/sections/about";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";
import { CONTAINER, EYEBROW, SECTION_Y } from "./layout";

// "Why Testopy" cards. Text: admin CMS "about.features", a fixed list paired
// with FEATURE_ICONS by slot.
const FEATURE_ICONS: LucideIcon[] = [BookOpenText, Target, BarChart3, BellRing];

export function AboutFeatures() {
  return <AboutFeaturesView content={useSiteContent(aboutFeatures)} />;
}

export function AboutFeaturesView({
  content: c,
}: {
  content: SectionContent<typeof aboutFeatures>;
}) {
  return (
    <section aria-labelledby="why-heading" className={cn(CONTAINER, SECTION_Y)}>
      <Reveal className="max-w-2xl">
        <p className={EYEBROW}>{c.eyebrow}</p>
        <h2 id="why-heading" className="type-display-lg mt-4 text-balance text-foreground">
          {c.heading}
        </h2>
      </Reveal>
      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {c.items.map((r, i) => {
          const Icon = FEATURE_ICONS[r.slot];
          return (
            <Reveal key={r.slot} delay={i * 0.06} className="h-full">
              <article className="group flex h-full flex-col rounded-[22px] border border-border bg-card p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-primary/25 hover:shadow-elevate motion-reduce:transform-none lg:p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-muted text-foreground/70 transition-colors duration-300 group-hover:bg-primary/[0.1] group-hover:text-primary">
                    <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground/70 tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-bold tracking-tight text-foreground lg:mt-10">
                  {r.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{r.text}</p>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
