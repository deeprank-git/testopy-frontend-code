import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  BellRing,
  BookOpenText,
  Clock3,
  Keyboard,
  Target,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CountUp, EASE, Reveal } from "@/components/brand/motion";
import { useSiteStats } from "@/hooks/use-site-stats";
import { useAuth } from "@/hooks/use-auth";
import { withCanonical } from "@/lib/page-meta";
import { cn } from "@/lib/utils";

const DESCRIPTION =
  "Testopy brings everything government exam aspirants need into one place: mock tests, previous year papers, current affairs, study material, typing practice and exam alerts.";

export const Route = createFileRoute("/about-us")({
  head: () =>
    withCanonical("/about-us", {
      meta: [
        { title: "About Us — Testopy" },
        { name: "description", content: DESCRIPTION },
        { property: "og:title", content: "About Testopy" },
        {
          property: "og:description",
          content: "Every aspirant deserves a fair chance to succeed.",
        },
      ],
    }),
  component: AboutPage,
});

/* Shared rhythm: every section uses the same container and vertical spacing. */
const CONTAINER = "container mx-auto px-4 lg:px-6";
const SECTION_Y = "py-20 lg:py-28";
const EYEBROW = "eyebrow text-primary";

function AboutPage() {
  return (
    <SiteShell>
      <Hero />
      <Impact />
      <Story />
      <MissionVision />
      <FounderMessage />
      <WhyTestopy />
      <FinalCta />
    </SiteShell>
  );
}

/* ───────────────────────── 1. Hero ───────────────────────── */

function Hero() {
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
        <div className="mt-10 grid items-center gap-14 lg:mt-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
          <div className="max-w-2xl">
            <motion.p {...enter(0)} className={EYEBROW}>
              About Testopy
            </motion.p>
            <motion.h1
              {...enter(0.06)}
              className="type-display-xl mt-5 text-balance text-foreground"
            >
              Every aspirant deserves a <span className="text-gradient-primary">fair chance</span>{" "}
              to succeed.
            </motion.h1>
            <motion.p
              {...enter(0.12)}
              className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground"
            >
              Testopy brings everything aspirants need to prepare smarter, practice better and move
              closer to their dream careers.
            </motion.p>
            <motion.div {...enter(0.18)} className="mt-9 flex flex-wrap gap-3">
              <Button
                size="lg"
                className="group h-12 rounded-full bg-brand-gradient px-7 text-white shadow-[0_10px_24px_-12px_rgb(112_71_245/0.8)] transition-[filter,box-shadow] hover:brightness-[1.06]"
                asChild
              >
                <Link to="/exams">
                  Explore Exams
                  <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 rounded-full bg-card/70 px-7 backdrop-blur"
                asChild
              >
                <Link to="/contact-us">Contact Us</Link>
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
            <HeroComposition />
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

        <div className="mt-5 grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto]">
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

/* ───────────────────────── 2. Impact ───────────────────────── */

function Impact() {
  // Every number is counted live by the backend (GET /api/stats); nothing is hardcoded.
  const { data: stats, isLoading } = useSiteStats();
  if (!isLoading && !stats) return null;
  const items = stats
    ? [
        { v: stats.exams, l: "Exams Covered" },
        { v: stats.tests, l: "Tests Available" },
        { v: stats.testsTaken, l: "Tests Taken" },
        { v: stats.currentAffairs.total, l: "Current Affairs Articles" },
        { v: stats.students, l: "Registered Aspirants" },
      ]
    : null;

  return (
    <section aria-labelledby="impact-heading" className="border-y border-border bg-card">
      <h2 id="impact-heading" className="sr-only">
        Testopy in numbers
      </h2>
      <dl className={cn(CONTAINER, "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5")}>
        {(items ?? Array.from({ length: 5 }, () => null)).map((s, i) => (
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

/* ───────────────────────── 3. Story ───────────────────────── */

const RESOURCES = [
  "Mock tests",
  "Previous year papers",
  "Current affairs",
  "Study material",
  "Typing practice",
  "Exam alerts",
];

function Story() {
  return (
    <section aria-labelledby="story-heading" className={cn(CONTAINER, SECTION_Y)}>
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
        <Reveal className="relative order-2 lg:order-1">
          <figure className="relative">
            <div className="overflow-hidden rounded-[22px] shadow-float">
              <img
                src="/images/cards/exam-1-960.webp"
                srcSet="/images/cards/exam-1-480.webp 480w, /images/cards/exam-1-960.webp 960w"
                sizes="(min-width: 1024px) 40vw, 100vw"
                alt="Rows of empty desks in an examination hall"
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            {/* The six resources the story is about, as one calm list on the photo. */}
            <figcaption className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/60 bg-white/85 p-4 shadow-card backdrop-blur-md sm:inset-x-6 sm:bottom-6 sm:p-5">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                One place for
              </div>
              <ul className="mt-2.5 flex flex-wrap gap-1.5">
                {RESOURCES.map((r) => (
                  <li
                    key={r}
                    className="rounded-full border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    {r}
                  </li>
                ))}
              </ul>
            </figcaption>
          </figure>
        </Reveal>

        <Reveal delay={0.06} className="order-1 lg:order-2">
          <p className={EYEBROW}>Our story</p>
          <h2 id="story-heading" className="type-display-lg mt-4 text-balance text-foreground">
            Built from an aspirant's struggle.
          </h2>
          <div className="mt-7 max-w-xl space-y-5 text-[17px] leading-relaxed text-muted-foreground">
            <p>
              Preparing for a government job often means juggling mock tests on one website,
              previous year papers on another, and current affairs, study material and typing
              practice somewhere else.
            </p>
            <p>
              Testopy was built to end that search. Everything an aspirant needs now lives in one
              place, so the hours go into preparing, not hunting for resources.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────── 4. Mission & Vision ───────────────────────── */

function MissionVision() {
  return (
    <section aria-label="Mission and vision" className={cn(CONTAINER, "pb-20 lg:pb-28")}>
      <div className="grid gap-5 md:grid-cols-2 lg:gap-6">
        <Reveal className="h-full">
          <article className="flex h-full flex-col rounded-[22px] border border-border bg-card p-8 shadow-card lg:p-10">
            <p className={EYEBROW}>Our mission</p>
            <p className="mt-6 text-pretty text-xl font-semibold leading-snug tracking-tight text-foreground lg:text-2xl">
              To make quality test preparation accessible to every aspirant across India and empower
              them with the right tools, practice and support to crack government exams.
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
            <p className="eyebrow relative text-white/80">Our vision</p>
            <p className="relative mt-6 text-pretty text-xl font-semibold leading-snug tracking-tight text-white lg:text-2xl">
              To be the most reliable and innovative platform for government exam preparation and a
              catalyst in shaping the careers of millions of aspiring individuals.
            </p>
          </article>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────── 5. Founder ───────────────────────── */

function FounderMessage() {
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
                src="/docs/founderImage.png"
                alt="Debabrata Roy, Founder & CEO of Testopy"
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
                  Debabrata Roy
                </span>
                <span className="block text-sm text-muted-foreground">
                  Founder &amp; CEO, Testopy
                </span>
              </span>
            </figcaption>
          </figure>
        </Reveal>

        <Reveal delay={0.08}>
          <p className={EYEBROW}>Founder's message</p>
          <h2 id="founder-heading" className="sr-only">
            A message from our founder, Debabrata Roy
          </h2>
          <span
            aria-hidden
            className="mt-6 block font-serif text-[96px] leading-[0.6] text-gradient-primary"
          >
            “
          </span>
          <blockquote className="mt-2 space-y-5 text-pretty text-xl font-medium leading-relaxed tracking-tight text-foreground md:text-[1.6rem] md:leading-[1.5]">
            <p>
              When I was preparing for government exams, I struggled to find a single platform that
              offered quality content, realistic mock tests, and actionable performance insights —
              all in one place. That struggle became the seed of Testopy.
            </p>
            <p>
              Today, I am proud to see aspirants across India use Testopy to work towards their
              dreams. Our mission is simple:{" "}
              <span className="text-gradient-primary font-semibold">
                give every aspirant the best possible chance to succeed
              </span>
              , regardless of their background or location.
            </p>
          </blockquote>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────── 6. Why Testopy ───────────────────────── */

const REASONS: { icon: LucideIcon; title: string; desc: string }[] = [
  {
    icon: BookOpenText,
    title: "Comprehensive Content",
    desc: "Detailed and exam-focused study material.",
  },
  {
    icon: Target,
    title: "Exam-Oriented Practice",
    desc: "Mock tests and previous year papers designed around exam patterns.",
  },
  {
    icon: BarChart3,
    title: "Performance Analytics",
    desc: "Performance insights to identify strengths and improve weak areas.",
  },
  {
    icon: BellRing,
    title: "Timely Updates",
    desc: "Notifications, exam dates and important alerts.",
  },
];

function WhyTestopy() {
  return (
    <section aria-labelledby="why-heading" className={cn(CONTAINER, SECTION_Y)}>
      <Reveal className="max-w-2xl">
        <p className={EYEBROW}>Why Testopy</p>
        <h2 id="why-heading" className="type-display-lg mt-4 text-balance text-foreground">
          Everything you need, in one place.
        </h2>
      </Reveal>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {REASONS.map((r, i) => (
          <Reveal key={r.title} delay={i * 0.06} className="h-full">
            <article className="group flex h-full flex-col rounded-[22px] border border-border bg-card p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-primary/25 hover:shadow-elevate motion-reduce:transform-none lg:p-7">
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-muted text-foreground/70 transition-colors duration-300 group-hover:bg-primary/[0.1] group-hover:text-primary">
                  <r.icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
                </span>
                <span className="text-sm font-semibold text-muted-foreground/70 tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-6 text-lg font-bold tracking-tight text-foreground lg:mt-10">
                {r.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{r.desc}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ───────────────────────── 7. Final CTA ───────────────────────── */

function FinalCta() {
  const { user } = useAuth();
  return (
    <section className={cn(CONTAINER, "pb-14 lg:pb-16")}>
      <Reveal>
        <div className="surface-ink relative overflow-hidden rounded-[22px] px-6 py-16 text-center sm:px-12 lg:py-20">
          <Rings />
          <h2 className="type-display-lg relative mx-auto max-w-3xl text-balance text-white">
            Your dream job is closer than you think.
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-pretty text-lg text-white/85">
            Prepare with confidence. Practice with purpose. Take the next step with Testopy.
          </p>
          <div className="relative mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="group h-12 w-full rounded-full bg-white px-8 text-[#3b1fb5] shadow-[0_10px_30px_-12px_rgb(15_10_60/0.5)] hover:bg-white/90 sm:w-auto"
              asChild
            >
              <Link to="/exams">
                Explore Exams
                <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            {user ? (
              <CtaGhost>
                <Link to="/dashboard">Go to Dashboard</Link>
              </CtaGhost>
            ) : (
              <CtaGhost>
                <Link to="/auth" search={{ mode: "signup" } as never}>
                  Create Free Account
                </Link>
              </CtaGhost>
            )}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function CtaGhost({ children }: { children: ReactNode }) {
  return (
    <Button
      size="lg"
      variant="outline"
      className="h-12 w-full rounded-full border-white/40 bg-white/10 px-8 text-white backdrop-blur hover:bg-white/20 hover:text-white sm:w-auto"
      asChild
    >
      {children}
    </Button>
  );
}

/** Thin concentric rings: the CTA's only decoration. */
function Rings() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {[280, 460, 640].map((d) => (
        <span
          key={d}
          className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.14]"
          style={{ width: d, height: d }}
        />
      ))}
      {[200, 360].map((d) => (
        <span
          key={d}
          className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10"
          style={{ width: d, height: d }}
        />
      ))}
    </div>
  );
}
