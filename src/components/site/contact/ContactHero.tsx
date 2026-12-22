import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Reveal } from "@/components/brand/motion";
import { useSiteContent } from "@/lib/cms/query";
import { contactHero } from "@/lib/cms/sections/contact";
import type { SectionContent } from "@/lib/cms/types";

// Contact Us hero. Text: admin CMS "contact.hero".

export function ContactHero() {
  return <ContactHeroView content={useSiteContent(contactHero)} />;
}

export function ContactHeroView({ content: c }: { content: SectionContent<typeof contactHero> }) {
  return (
    <section className="relative overflow-hidden bg-hero-radial">
      <div className="container mx-auto px-4 pt-6 pb-12 lg:px-6 lg:pb-16">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Contact Us" }]} />
        <Reveal className="mx-auto mt-10 max-w-2xl text-center lg:mt-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            {c.eyebrow}
          </p>
          <h1 className="type-display-lg mt-4 text-balance text-foreground">
            {c.titleBefore} <span className="text-gradient-primary">{c.titleHighlight}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
            {c.subtitle}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
