import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/brand/motion";
import { useAuth } from "@/hooks/use-auth";
import { useSiteContent } from "@/lib/cms/query";
import { aboutCta } from "@/lib/cms/sections/about";
import type { SectionContent } from "@/lib/cms/types";
import { cn } from "@/lib/utils";
import { CONTAINER } from "./layout";

// The closing banner. Text: admin CMS "about.cta".

export function AboutCta() {
  return <AboutCtaView content={useSiteContent(aboutCta)} />;
}

export function AboutCtaView({ content: c }: { content: SectionContent<typeof aboutCta> }) {
  const { user } = useAuth();
  return (
    <section className={cn(CONTAINER, "pb-14 lg:pb-16")}>
      <Reveal>
        <div className="surface-ink relative overflow-hidden rounded-[22px] px-6 py-16 text-center sm:px-12 lg:py-20">
          <Rings />
          <h2 className="type-display-lg relative mx-auto max-w-3xl text-balance text-white">
            {c.heading}
          </h2>
          <p className="relative mx-auto mt-5 max-w-xl text-pretty text-lg text-white/85">
            {c.text}
          </p>
          <div className="relative mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              className="group h-12 w-full rounded-full bg-white px-8 text-[#3b1fb5] shadow-[0_10px_30px_-12px_rgb(15_10_60/0.5)] hover:bg-white/90 sm:w-auto"
              asChild
            >
              <Link to="/exams">
                {c.primaryCta}
                <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            {user ? (
              <CtaGhost>
                <Link to="/dashboard">{c.dashboardCta}</Link>
              </CtaGhost>
            ) : (
              <CtaGhost>
                <Link to="/auth" search={{ mode: "signup" } as never}>
                  {c.signupCta}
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
