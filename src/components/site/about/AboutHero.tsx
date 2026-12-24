import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Clock3, Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { EASE } from "@/components/brand/motion";
import { useSiteStats } from "@/hooks/use-site-stats";
import { useSiteContent } from "@/lib/cms/query";
import { cmsImageUrl } from "@/lib/cms/image-url";
import { aboutHero } from "@/lib/cms/sections/about";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";
import { CONTAINER, EYEBROW } from "./layout";

// About Us hero. Text: admin CMS "about.hero". The sample test screen on the
// right is an illustration of the product and stays in code, unless an
// admin sets their own picture ("image").

export function AboutHero() {
  return <AboutHeroView content={useSiteContent(aboutHero)} />;
}

export function AboutHeroView({ content: c }: { content: SectionContent<typeof aboutHero> }) {
  const reduce = useReducedMotion();
  const enter = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, ease: EASE, delay },
        };

  return (
    <section className="relative overflow-hidden bg-hero-radial">
      <div className={cn(CONTAINER, "pt-6 pb-16 lg:pb-24")}>
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "About Us" }]} />
        <div className="mt-10 grid grid-cols-1 items-center gap-14 lg:mt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
          <div className="max-w-2xl">
            <motion.p {...enter(0)} className={EYEBROW}>
              {c.eyebrow}
            </motion.p>
            <motion.h1
              {...enter(0.06)}
              className="type-display-xl mt-5 text-balance text-foreground"
            >
              {c.titleBefore} <span className="text-gradient-primary">{c.titleHighlight}</span>{" "}
              {c.titleAfter}
            </motion.h1>
            <motion.p
              {...enter(0.12)}
              className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground"
            >
              {c.subtitle}
            </motion.p>
            <motion.div {...enter(0.18)} className="mt-9 flex flex-wrap gap-3">
              <Button
                size="lg"
                className="group h-12 rounded-full bg-brand-gradient px-7 text-white shadow-[0_10px_24px_-12px_rgb(112_71_245/0.8)] transition-[filter,box-shadow] hover:brightness-[1.06]"
                asChild
              >
                <Link to="/exams">
                  {c.primaryCta}
                  <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 rounded-full bg-card/70 px-7 backdrop-blur"
                asChild
              >
                <Link to="/contact-us">{c.secondaryCta}</Link>
              </Button>
            </motion.div>
          </div>

          <motion.div
            {...(reduce
              ? {}
              : {
                  initial: { opacity: 0, y: 24, scale: 0.98 },
                  animate: { opacity: 1, y: 0, scale: 1 },
                  transition: { duration: 0.9, ease: EASE, delay: 0.15 },
                })}
          >
            {c.image ? (
              <img
                src={cmsImageUrl(c.image)}
                alt={c.imageAlt}
                decoding="async"
                className="w-full rounded-[26px] object-cover shadow-float"
              />
            ) : (
              <HeroComposition />
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// Real exam-authority marks already in the project (see public/images/exam-authorities/CREDITS.md).
const AUTHORITIES = [
  { src: "/images/exam-authorities/ssc.webp", alt: "SSC" },
  { src: "/images/exam-authorities/upsc.png", alt: "UPSC" },
  { src: "/images/exam-authorities/ibps.png", alt: "IBPS" },
  { src: "/images/exam-authorities/indian-army.png", alt: "Indian Army" },
];

/**
 * The hero's right side: a still of the Testopy test interface (a mock-test
 * question, its timer and question palette) with two smaller cards. It is an
 * illustration of the product, so it is hidden from assistive tech; the only
 * number it shows besides the illustrative timer is the live exam count.
 */
function HeroComposition() {
  const { data: stats } = useSiteStats();
  const palette = ["a", "a", "a", "m", "a", "a", "c", "n", "n", "n", "n", "n"] as const;

  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[560px] select-none">
      {/* Soft halo */}
      <div className="pointer-events-none absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--brand-violet)_22%,transparent),transparent)] blur-2xl" />

      {/* Test interface */}
      <div className="relative rounded-[22px] border border-border/80 bg-card/95 p-5 shadow-float backdrop-blur sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-white p-1">
              <img src={AUTHORITIES[0].src} alt="" className="h-full w-full object-contain" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-foreground">SSC CGL · Tier-I</div>
              <div className="text-xs text-muted-foreground">Mock Test</div>
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary/[0.08] px-3 py-1.5 text-xs font-semibold text-primary tabular-nums">
            <Clock3 className="h-3.5 w-3.5" strokeWidth={2} /> 42:18
          </span>
        </div>

        <div className="mt-5 flex gap-1.5 overflow-hidden text-[11px] font-medium">
          {["Reasoning", "General Awareness", "Quant", "English"].map((s, i) => (
            <span
              key={s}
              className={cn(
                "shrink-0 rounded-full px-2.5 py-1",
                i === 1 ? "bg-foreground text-background" : "bg-muted text-muted-foreground",
              )}
            >
              {s}
            </span>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <div className="text-xs font-semibold text-muted-foreground">Question 7</div>
            <p className="mt-1.5 text-[15px] font-semibold leading-snug text-foreground">
              Which Article of the Indian Constitution guarantees equality before the law?
            </p>
            <ul className="mt-4 space-y-2">
              {["Article 14", "Article 19", "Article 21", "Article 32"].map((o, i) => (
                <li
                  key={o}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm",
                    i === 0
                      ? "border-primary/40 bg-primary/[0.06] font-semibold text-foreground"
                      : "border-border text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold",
                      i === 0
                        ? "border-transparent bg-brand-gradient text-white"
                        : "border-border text-muted-foreground",
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  {o}
                </li>
              ))}
            </ul>
          </div>
          <div className="hidden w-[104px] sm:block">
            <div className="text-xs font-semibold text-muted-foreground">Palette</div>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {palette.map((p, i) => (
                <span
                  key={i}
                  className={cn(
                    "grid aspect-square place-items-center rounded-md text-[9px] font-semibold",
                    p === "a" && "bg-success/15 text-success-foreground",
                    p === "m" && "bg-primary/15 text-primary",
                    p === "c" && "bg-brand-gradient text-white",
                    p === "n" && "bg-muted text-muted-foreground",
                  )}
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Exams covered — live count */}
      <div className="absolute -bottom-12 -right-2 hidden rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-float sm:block xl:-right-6">
        <div className="flex -space-x-2">
          {AUTHORITIES.map((a) => (
            <span
              key={a.alt}
              className="grid h-8 w-8 place-items-center overflow-hidden rounded-full border-2 border-card bg-white p-0.5 ring-1 ring-border"
            >
              <img src={a.src} alt="" className="h-full w-full object-contain" />
            </span>
          ))}
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          {stats ? (
            <>
              <b className="font-semibold text-foreground tabular-nums">
                {stats.exams.toLocaleString("en-IN")}
              </b>{" "}
              exams covered
            </>
          ) : (
            "Central & state exams"
          )}
        </div>
      </div>

      {/* Typing practice */}
      <div className="absolute -bottom-12 -left-2 hidden items-center gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-float sm:flex xl:-left-8">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/[0.08] text-primary">
          <Keyboard className="h-4.5 w-4.5" strokeWidth={1.75} />
        </span>
        <div>
          <div className="text-sm font-semibold text-foreground">Typing practice</div>
          <div className="text-xs text-muted-foreground">English · Hindi · Bengali</div>
        </div>
      </div>
    </div>
  );
}
