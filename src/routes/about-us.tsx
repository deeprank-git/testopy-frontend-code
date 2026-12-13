import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Eye, Target, BookOpen, BarChart3, Bell, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CountUp, Reveal } from "@/components/brand/motion";
import { useSiteStats } from "@/hooks/use-site-stats";
import { formatCount } from "@/lib/stats";
import { withCanonical } from "@/lib/page-meta";

export const Route = createFileRoute("/about-us")({
  head: () =>
    withCanonical("/about-us", {
      meta: [
        { title: "About Us — Testopy" },
        {
          name: "description",
          content:
            "Testopy is an online platform for government exam preparation: mock tests, previous year papers, current affairs and exam alerts.",
        },
        { property: "og:title", content: "About Testopy" },
        {
          property: "og:description",
          content: "Empowering aspirants, building futures with quality test prep.",
        },
      ],
    }),
  component: AboutPage,
});

const REASONS = [
  {
    icon: BookOpen,
    title: "Comprehensive Content",
    desc: "Detailed and exam-focused study material curated by experts.",
    tone: "from-brand-blue to-brand-violet",
  },
  {
    icon: Target,
    title: "Exam-Oriented Practice",
    desc: "Mock tests and PYQ papers designed as per the latest exam pattern.",
    tone: "from-brand-violet to-fuchsia-500",
  },
  {
    icon: BarChart3,
    title: "Performance Analytics",
    desc: "In-depth reports help you identify strengths and improve weak areas.",
    tone: "from-brand-green to-teal-500",
  },
  {
    icon: Bell,
    title: "Timely Updates",
    desc: "Stay updated with the latest notifications, exam dates and important alerts.",
    tone: "from-brand-amber to-brand-coral",
  },
];

function AboutPage() {
  // Every number here is counted live by the backend (GET /api/stats).
  const { data: stats } = useSiteStats();
  const STATS = stats
    ? [
        { v: stats.exams, l: "Exams covered" },
        { v: stats.tests, l: "Tests available" },
        { v: stats.testsTaken, l: "Tests taken" },
        { v: stats.currentAffairs.total, l: "Current affairs articles" },
        { v: stats.students, l: "Registered aspirants" },
      ]
    : [];

  return (
    <SiteShell>
      {/* Hero: editorial statement */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-hero-radial" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-grid opacity-50 mask-fade-radial"
        />
        <div className="relative container mx-auto px-4 pb-16 pt-6 lg:px-6 lg:pb-24">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "About Us" }]} />
          <div className="mt-12 max-w-5xl">
            <div className="eyebrow text-primary">About Testopy</div>
            <h1 className="type-display-xl mt-5 text-balance">
              Empowering aspirants. <span className="text-gradient-primary">Building futures.</span>
            </h1>
            <div className="mt-8 grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end">
              <p className="text-lg text-muted-foreground text-pretty md:text-xl">
                Testopy is an online platform for government exam preparation. We provide the right
                resources, practice and guidance to help aspirants achieve their goals and build
                successful careers.
              </p>
              <div className="flex flex-wrap gap-3 md:justify-end">
                <Button
                  size="lg"
                  className="h-12 rounded-full bg-brand-gradient px-7 text-white"
                  asChild
                >
                  <Link to="/exams">
                    Explore Exams <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" className="h-12 rounded-full px-7" asChild>
                  <Link to="/contact-us">Contact us</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live statistics */}
      {STATS.length > 0 && (
        <section className="border-y border-border bg-card">
          <div className="container mx-auto grid grid-cols-2 px-4 md:grid-cols-5 lg:px-6">
            {STATS.map((s, i) => (
              <div
                key={s.l}
                className={`px-2 py-8 md:px-6 ${i > 0 ? "md:border-l md:border-border" : ""}`}
              >
                <div className="font-display text-3xl font-extrabold tracking-tight tabular md:text-4xl">
                  <CountUp value={s.v} />
                </div>
                <div className="mt-1 text-sm text-muted-foreground">{s.l}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Story + mission/vision */}
      <section className="container mx-auto grid gap-12 px-4 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:px-6 lg:py-28">
        <Reveal>
          <div className="eyebrow text-primary">Our story</div>
          <h2 className="type-display-md mt-3">Built from an aspirant's struggle.</h2>
          <p className="mt-5 leading-relaxed text-muted-foreground">
            Preparing for a government job means juggling mock tests on one site, previous papers on
            another and current affairs somewhere else. Testopy brings them together — free mock
            tests, previous year papers, daily current affairs, study material, typing practice and
            exam alerts — so aspirants can spend their time preparing, not searching.
          </p>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2">
          <Reveal delay={0.05}>
            <div className="h-full rounded-3xl border border-border bg-card p-7">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-soft text-primary">
                <Target className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-xl font-bold">Our Mission</h3>
              <p className="mt-2 text-muted-foreground">
                To make quality test preparation accessible to every aspirant across India and
                empower them with the right tools, practice and support to crack government exams.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="surface-ink h-full rounded-3xl p-7">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-brand-lime">
                <Eye className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-xl font-bold text-white">Our Vision</h3>
              <p className="mt-2 text-white/65">
                To be the most reliable and innovative platform for government exam preparation and
                a catalyst in shaping the careers of millions of aspiring individuals.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Founder's message */}
      <section className="relative overflow-hidden border-y border-border bg-card py-20 lg:py-28">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-dots opacity-40 mask-fade-radial"
        />
        <div className="relative container mx-auto grid items-center gap-12 px-4 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-6">
          <Reveal className="mx-auto w-full max-w-sm">
            <figure className="relative">
              <div
                aria-hidden
                className="absolute -inset-3 rotate-3 rounded-[32px] bg-brand-gradient opacity-90"
              />
              <img
                src="/docs/founderImage.png"
                alt="Debabrata Roy — Founder & CEO, Testopy"
                className="relative aspect-[4/5] w-full rounded-[28px] bg-muted object-cover object-top shadow-float"
                loading="lazy"
              />
              <figcaption className="relative -mt-10 ml-6 inline-block rounded-2xl border border-border bg-card px-5 py-3 shadow-float">
                <div className="font-display text-lg font-bold">Debabrata Roy</div>
                <div className="text-sm text-muted-foreground">Founder & CEO, Testopy</div>
              </figcaption>
            </figure>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="eyebrow text-primary">Founder's message</div>
            <Quote className="mt-6 h-10 w-10 text-brand-violet" />
            <blockquote className="mt-4 font-display text-xl font-semibold leading-relaxed tracking-tight text-foreground md:text-2xl">
              “When I was preparing for government exams, I struggled to find a single platform that
              offered quality content, realistic mock tests, and actionable performance insights —
              all in one place. That struggle became the seed of Testopy. Today, I am proud to see
              aspirants across India use Testopy to work towards their dreams. Our mission is
              simple: give every aspirant the best possible chance to succeed, regardless of their
              background or location.”
            </blockquote>
          </Reveal>
        </div>
      </section>

      {/* Why Testopy */}
      <section className="container mx-auto px-4 py-20 lg:px-6 lg:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <div className="eyebrow text-primary">Why Testopy</div>
          <h2 className="type-display-md mt-3">Everything you need, in one place.</h2>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {REASONS.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.06} className="h-full">
              <div className="group h-full rounded-3xl border border-border bg-card p-6 lift">
                <span
                  className={`grid h-12 w-12 place-items-center rounded-2xl bg-linear-to-br text-white shadow-sm ${r.tone}`}
                >
                  <r.icon className="h-5 w-5" />
                </span>
                <div className="mt-6 font-display text-sm font-bold text-muted-foreground/60 tabular">
                  0{i + 1}
                </div>
                <h3 className="mt-1 font-display text-lg font-bold">{r.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{r.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 pb-4 lg:px-6">
        <div className="surface-ink relative overflow-hidden rounded-[32px] px-6 py-14 sm:px-12 md:flex md:items-center md:justify-between md:gap-10">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07] invert mask-fade-radial"
          />
          <div className="relative">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-white md:text-4xl">
              Your dream job is closer than you think.
            </h2>
            <p className="mt-3 text-white/60">
              {stats && stats.students > 0
                ? `Join ${formatCount(stats.students)} aspirants already preparing on Testopy.`
                : "Start preparing with Testopy today."}
            </p>
          </div>
          <Button
            size="lg"
            className="relative mt-8 h-12 shrink-0 rounded-full bg-white px-8 text-ink hover:bg-white/90 md:mt-0"
            asChild
          >
            <Link to="/auth" search={{ mode: "signup" } as never}>
              Start Your Journey <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </SiteShell>
  );
}
