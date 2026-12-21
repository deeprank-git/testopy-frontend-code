import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { IconType } from "react-icons";
import {
  PiBooksDuotone,
  PiFilePdfDuotone,
  PiKeyboardDuotone,
  PiNewspaperClippingDuotone,
} from "react-icons/pi";
import { Button } from "@/components/ui/button";
import { useSiteContent } from "@/lib/cms/query";
import { cmsImageUrl } from "@/lib/cms/image-url";
import { homeHero } from "@/lib/cms/sections/home";
import type { SectionContent } from "@/lib/cms/types";

// The original centred hero — same message and two actions — with refined
// type, spacing and a quiet background, followed by the "Explore More
// Resources" banner. Entrance motion is a short CSS fade (it runs before
// hydration, so the headline is never hidden) and is skipped entirely when the
// visitor prefers reduced motion.
//
// The text comes from the admin CMS (section "home.hero", lib/cms/sections/
// home.ts); HomeHeroView is also the CMS editor's preview.

type ResourceTo =
  | "/dashboard/previous-year-papers"
  | "/study-material"
  | "/typing-test"
  | "/current-affairs";

// Links and icons for the quick tiles, by slot. Their titles are the CMS
// "tiles" list (a fixed list: tile i always pairs with RESOURCES[i]).
const RESOURCES: { to: ResourceTo; icon: IconType }[] = [
  { to: "/dashboard/previous-year-papers", icon: PiBooksDuotone },
  { to: "/study-material", icon: PiFilePdfDuotone },
  { to: "/typing-test", icon: PiKeyboardDuotone },
  { to: "/current-affairs", icon: PiNewspaperClippingDuotone },
];

type HeroContent = SectionContent<typeof homeHero>;

export function HomeHero() {
  return <HomeHeroView content={useSiteContent(homeHero)} />;
}

export function HomeHeroView({ content: c }: { content: HeroContent }) {
  return (
    <section className="relative -mt-16 overflow-hidden pt-16 lg:-mt-[72px] lg:pt-[72px]">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {c.backgroundImage ? (
          <>
            <img
              src={cmsImageUrl(c.backgroundImage)}
              alt=""
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
            {/* Fades the picture so the headline stays readable. */}
            <div className="absolute inset-0 bg-background/75" />
          </>
        ) : (
          <>
            <div className="absolute inset-0 bg-hero-radial" />
            <div className="absolute inset-0 bg-grid opacity-40 mask-fade-radial" />
          </>
        )}
      </div>

      <div className="container relative mx-auto px-4 pb-12 pt-12 md:pt-16 lg:px-6 lg:pb-16">
        <div className="mx-auto flex max-w-6xl flex-col items-center text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
          <h1 className="type-display-xl text-balance text-foreground">
            {c.titleBefore} <br className="hidden md:block" />
            <span className="text-gradient-primary">{c.titleHighlight}</span> {c.titleAfter}
          </h1>
          <p className="mt-5 font-display text-xl font-bold md:text-2xl">
            {c.tagline1} <span className="text-muted-foreground">{c.tagline2}</span>{" "}
            <span className="text-primary">{c.tagline3}</span>
          </p>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground text-pretty md:text-lg">
            {c.subtitle}
          </p>
          <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
            <Button
              size="lg"
              className="group h-12 rounded-full px-7 shadow-[0_10px_24px_-10px_rgb(112_71_245/0.8)]"
              asChild
            >
              <Link to="/dashboard/mock-tests">
                {c.primaryCta}
                <ArrowRight className="ml-1 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="group h-12 rounded-full bg-card px-7"
              asChild
            >
              <Link to="/exams">
                {c.secondaryCta}
                <ArrowRight className="ml-1 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-12 md:mt-14 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-700">
          <ResourceBanner content={c} />
        </div>
      </div>
    </section>
  );
}

/**
 * One unified panel: illustration, heading, then four resource shortcuts.
 * Desktop is a single row; tablet puts the shortcuts on a row beneath the
 * heading; mobile stacks everything with the shortcuts in a 2×2 grid.
 */
function ResourceBanner({ content: c }: { content: HeroContent }) {
  return (
    <section
      aria-labelledby="explore-resources-heading"
      className="relative overflow-hidden rounded-[22px] border border-[#e9e4ff] bg-linear-to-br from-white via-white to-[#f4f0ff] p-4 shadow-[0_1px_2px_rgb(17_24_39/0.04),0_20px_48px_-28px_rgb(112_71_245/0.45)] sm:p-5 lg:p-6"
    >
      {/* Soft lavender glow behind the illustration. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-[#efe9ff] blur-3xl"
      />

      <div className="relative flex flex-col gap-5 xl:flex-row xl:items-center xl:gap-6">
        <div className="flex items-center gap-4 text-left sm:gap-5 xl:w-[38%] xl:shrink-0">
          <img
            src={cmsImageUrl(c.resourcesImage)}
            alt=""
            width={320}
            height={372}
            loading="lazy"
            decoding="async"
            className="h-24 w-auto shrink-0 drop-shadow-[0_14px_18px_rgb(76_45_180/0.18)] sm:h-28 xl:h-32"
          />
          <div className="min-w-0">
            <h2
              id="explore-resources-heading"
              className="text-xl font-bold leading-tight tracking-tight text-foreground sm:text-2xl"
            >
              {c.resourcesTitle}{" "}
              <span className="whitespace-nowrap text-primary">{c.resourcesHighlight}</span>
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground text-pretty">
              {c.resourcesSubtitle}
            </p>
          </div>
        </div>

        <ul className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {c.tiles.map(({ slot, title, subtitle }) => {
            // Paired by slot, never by index: hiding a tile must not shift the others' links.
            const { to, icon: Icon } = RESOURCES[slot];
            return (
              <li key={to}>
                <Link
                  to={to}
                  className="group flex h-full flex-col gap-3 rounded-2xl border border-border/80 bg-white/90 p-3.5 text-left shadow-[0_1px_2px_rgb(17_24_39/0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_12px_28px_-16px_rgb(112_71_245/0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 motion-reduce:transform-none sm:p-4"
                >
                  <span className="flex items-start justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary-soft text-primary ring-1 ring-primary/10 transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-5 w-5" />
                    </span>
                    <ArrowUpRight
                      aria-hidden
                      className="h-4 w-4 text-muted-foreground/60 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                    />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold leading-tight text-foreground">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{subtitle}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
