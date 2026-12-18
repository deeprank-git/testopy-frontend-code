// Optional testimonials block at the end of the home page (admin CMS
// "home.testimonials"). Off by default and starts with no quotes.
import { Quote } from "lucide-react";
import { cmsImageUrl } from "@/lib/cms/image-url";
import { useSiteContent } from "@/lib/cms/query";
import { homeTestimonials } from "@/lib/cms/sections/home";
import type { SectionContent } from "@/lib/cms/types";
import { CARD, HomeSection } from "./HomeCards";

export function HomeTestimonials() {
  return <HomeTestimonialsView content={useSiteContent(homeTestimonials)} />;
}

export function HomeTestimonialsView({
  content: c,
}: {
  content: SectionContent<typeof homeTestimonials>;
}) {
  const items = c.items.filter((i) => i.quote.trim());
  if (!c.show || items.length === 0) return null;
  return (
    <HomeSection title={c.heading}>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((t) => (
          <li key={t.slot} className={`${CARD} gap-5 p-6`}>
            <Quote aria-hidden className="h-6 w-6 text-primary/40" />
            <blockquote className="flex-1 text-[15px] leading-relaxed text-foreground">
              {t.quote}
            </blockquote>
            {(t.name || t.role) && (
              <div className="flex items-center gap-3 border-t border-border pt-4">
                {t.avatar ? (
                  <img
                    src={cmsImageUrl(t.avatar)}
                    alt=""
                    loading="lazy"
                    className="h-10 w-10 shrink-0 rounded-full bg-muted object-cover"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-soft font-semibold text-primary"
                  >
                    {(t.name.trim()[0] ?? "?").toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  {t.name && <div className="truncate text-sm font-semibold">{t.name}</div>}
                  {t.role && <div className="truncate text-xs text-muted-foreground">{t.role}</div>}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
