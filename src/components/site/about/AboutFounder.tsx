import { Reveal } from "@/components/brand/motion";
import { RichText } from "@/components/site/RichText";
import { useSiteContent } from "@/lib/cms/query";
import { cmsImageUrl } from "@/lib/cms/image-url";
import { aboutFounder } from "@/lib/cms/sections/about";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";
import { CONTAINER, EYEBROW, SECTION_Y } from "./layout";

// Founder's message. Text: admin CMS "about.founder"; the message is rich
// text whose bold words show as the gradient highlight (.rich-gradient-strong).

export function AboutFounder() {
  return <AboutFounderView content={useSiteContent(aboutFounder)} />;
}

export function AboutFounderView({ content: c }: { content: SectionContent<typeof aboutFounder> }) {
  return (
    <section
      aria-labelledby="founder-heading"
      className="relative overflow-hidden border-y border-border bg-card"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 top-1/2 h-[520px] w-[520px] -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--brand-violet)_10%,transparent),transparent)]"
      />
      <div
        className={cn(
          CONTAINER,
          SECTION_Y,
          "relative grid items-center gap-14 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20",
        )}
      >
        <Reveal className="mx-auto w-full max-w-[400px] pr-3 sm:pr-4">
          <figure>
            <div className="relative">
              {/* Purple accent plate, offset behind the unaltered photograph. */}
              <div
                aria-hidden
                className="absolute inset-0 translate-x-3 translate-y-3 rounded-[26px] bg-brand-gradient opacity-90 sm:translate-x-4 sm:translate-y-4"
              />
              <img
                src={cmsImageUrl(c.photo)}
                alt={c.photoAlt}
                width={800}
                height={800}
                loading="lazy"
                decoding="async"
                className="relative aspect-[4/5] w-full rounded-[26px] bg-muted object-cover object-top shadow-float"
              />
            </div>
            <figcaption className="mt-10 flex items-center gap-4">
              <span aria-hidden className="h-px w-10 bg-brand-gradient" />
              <span>
                <span className="block text-lg font-bold tracking-tight text-foreground">
                  {c.name}
                </span>
                <span className="block text-sm text-muted-foreground">{c.role}</span>
              </span>
            </figcaption>
          </figure>
        </Reveal>

        <Reveal delay={0.08}>
          <p className={EYEBROW}>{c.eyebrow}</p>
          <h2 id="founder-heading" className="sr-only">
            A message from our founder, {c.name}
          </h2>
          <span
            aria-hidden
            className="mt-6 block font-serif text-[96px] leading-[0.6] text-gradient-primary"
          >
            “
          </span>
          <RichText
            as="blockquote"
            html={c.messageHtml}
            className="rich-gradient-strong mt-2 space-y-5 text-pretty text-xl font-medium leading-relaxed tracking-tight text-foreground md:text-[1.6rem] md:leading-[1.5]"
          />
        </Reveal>
      </div>
    </section>
  );
}
