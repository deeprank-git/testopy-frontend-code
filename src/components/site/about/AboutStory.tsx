import { Reveal } from "@/components/brand/motion";
import { useSiteContent } from "@/lib/cms/query";
import { cmsImageUrl } from "@/lib/cms/image-url";
import { aboutStory } from "@/lib/cms/sections/about";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";
import { CONTAINER, EYEBROW, SECTION_Y } from "./layout";

// "Our story". Text: admin CMS "about.story".

export function AboutStory() {
  return <AboutStoryView content={useSiteContent(aboutStory)} />;
}

export function AboutStoryView({ content: c }: { content: SectionContent<typeof aboutStory> }) {
  const caption = c.captionItems.filter((r) => r.label.trim());
  return (
    <section aria-labelledby="story-heading" className={cn(CONTAINER, SECTION_Y)}>
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
        <Reveal className="relative order-2 lg:order-1">
          <figure className="relative">
            <div className="overflow-hidden rounded-[22px] shadow-float">
              <img
                src={cmsImageUrl(c.photo)}
                // The built-in photo has a smaller copy for phones; an admin's has one size.
                {...(c.photo === aboutStory.fields.photo.default
                  ? {
                      srcSet:
                        "/images/cards/exam-1-480.webp 480w, /images/cards/exam-1-960.webp 960w",
                      sizes: "(min-width: 1024px) 40vw, 100vw",
                    }
                  : {})}
                alt={c.photoAlt}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            {/* The six resources the story is about, as one calm list on the photo. */}
            {caption.length > 0 && (
              <figcaption className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/60 bg-white/85 p-4 shadow-card backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-5">
                <div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  {c.captionTitle}
                </div>
                <ul className="mt-2.5 flex flex-wrap gap-1.5">
                  {caption.map((r) => (
                    <li
                      key={r.slot}
                      className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground"
                    >
                      {r.label}
                    </li>
                  ))}
                </ul>
              </figcaption>
            )}
          </figure>
        </Reveal>

        <Reveal delay={0.06} className="order-1 lg:order-2">
          <p className={EYEBROW}>{c.eyebrow}</p>
          <h2 id="story-heading" className="type-display-lg mt-4 text-balance text-foreground">
            {c.heading}
          </h2>
          <div className="mt-7 max-w-xl space-y-5 text-[17px] leading-relaxed text-muted-foreground">
            {c.paragraphs
              .filter((p) => p.text.trim())
              .map((p) => (
                <p key={p.slot}>{p.text}</p>
              ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
