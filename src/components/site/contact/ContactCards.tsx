import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, LifeBuoy, Mail, type LucideIcon } from "lucide-react";
import { Reveal } from "@/components/brand/motion";
import { unwrapItem } from "@/lib/api-unwrap";
import { useSiteContent } from "@/lib/cms/query";
import { contactCards } from "@/lib/cms/sections/contact";
import type { SectionContent } from "@/lib/cms/types";
import { getSettings } from "@/services/settingService";

// The info cards beside the Contact Us form. Text: admin CMS "contact.cards",
// a fixed list paired with CARD_ICONS by slot. Slot 0 (Email Support) shows
// the contact email from Admin → Settings as its bold line.
const CARD_ICONS: LucideIcon[] = [Mail, Clock, LifeBuoy];
const EMAIL_SLOT = 0;

// Used only when Admin → Settings → Contact email is empty.
const FALLBACK_EMAIL = "support@testopy.com";

/** The contact email, or undefined while it is unknown (render a placeholder). */
function useContactEmail() {
  const { data: settingsRes, isError: settingsError } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });
  // The address is admin-configured and the settings may already be cached in
  // the browser but not on the server, so it renders after mount: the server
  // and the first client render both show the placeholder (no hydration mismatch).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return !mounted
    ? undefined
    : !settingsRes && !settingsError
      ? undefined
      : unwrapItem<{ contactEmail?: string }>(settingsRes)?.contactEmail?.trim() || FALLBACK_EMAIL;
}

export function ContactCards() {
  return <ContactCardsView content={useSiteContent(contactCards)} />;
}

export function ContactCardsView({ content: c }: { content: SectionContent<typeof contactCards> }) {
  const contactEmail = useContactEmail();
  return (
    <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-1 md:gap-5">
      {c.cards.map((card, i) => (
        <InfoCard key={card.slot} icon={CARD_ICONS[card.slot]} title={card.title} delay={i * 0.06}>
          {card.slot === EMAIL_SLOT ? (
            contactEmail ? (
              <a
                href={`mailto:${contactEmail}`}
                className="block break-all text-[15px] font-semibold text-foreground transition-colors hover:text-primary"
              >
                {contactEmail}
              </a>
            ) : (
              <span
                aria-hidden
                className="my-[3px] block h-[17px] w-44 animate-pulse rounded-md bg-muted"
              />
            )
          ) : (
            card.value && <p className="text-[15px] font-semibold text-foreground">{card.value}</p>
          )}
          <p className="mt-1 text-sm text-muted-foreground">{card.text}</p>
        </InfoCard>
      ))}
    </div>
  );
}

function InfoCard({
  icon: Icon,
  title,
  delay,
  children,
}: {
  icon: LucideIcon;
  title: string;
  delay: number;
  children: ReactNode;
}) {
  return (
    <Reveal delay={delay} className="h-full">
      <div className="group flex h-full gap-4 rounded-[22px] border border-border bg-card p-5 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-elevate motion-reduce:transform-none sm:flex-col md:flex-row lg:p-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/[0.08] text-primary ring-1 ring-inset ring-primary/10 transition-colors duration-300 group-hover:bg-primary/[0.13]">
          <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {title}
          </h2>
          <div className="mt-1.5">{children}</div>
        </div>
      </div>
    </Reveal>
  );
}
