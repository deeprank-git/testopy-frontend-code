import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  Headset,
  MessageCircle,
  Send,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { unwrapItem } from "@/lib/api-unwrap";
import { getSettings } from "@/services/settingService";
import { cn } from "@/lib/utils";
import { useSiteContent } from "@/lib/cms/query";
import { layoutCommunity } from "@/lib/cms/sections/layout";
import type { SectionContent } from "@/lib/cms/types";

type SiteSettings = { socialLinks?: Record<string, string> };

type Item = {
  key: string;
  icon: LucideIcon;
  iconClass: string;
  rowClass: string;
  hoverClass: string;
  href?: string;
  to?: "/contact-us";
};

// Each row's icon, colours and link, by slot (the CMS rows pair with these).
const communityItems = (social: Record<string, string>): Item[] => [
  {
    key: "whatsapp",
    icon: MessageCircle,
    iconClass: "bg-emerald-500",
    rowClass: "bg-emerald-50 dark:bg-emerald-950/40",
    hoverClass: "hover:bg-emerald-100 dark:hover:bg-emerald-950/70",
    href: social.whatsapp?.trim() || undefined,
  },
  {
    key: "telegram",
    icon: Send,
    iconClass: "bg-sky-500",
    rowClass: "bg-sky-50 dark:bg-sky-950/40",
    hoverClass: "hover:bg-sky-100 dark:hover:bg-sky-950/70",
    href: social.telegram?.trim() || undefined,
  },
  {
    key: "contact",
    icon: Headset,
    iconClass: "bg-violet-500",
    rowClass: "bg-violet-50 dark:bg-violet-950/40",
    hoverClass: "hover:bg-violet-100 dark:hover:bg-violet-950/70",
    to: "/contact-us",
  },
];

type CommunityContent = SectionContent<typeof layoutCommunity>;

/**
 * Floating chat button (bottom right) that opens "Join Our Groups":
 * WhatsApp Channel, Telegram Group and Contact Us. The group links come from
 * the admin Settings page (socialLinks.whatsapp / socialLinks.telegram); a
 * group without a link yet shows "Coming soon". Contact Us opens the Contact Us page.
 * The text is admin CMS "layout.community"; its rows pair with
 * communityItems()[slot] (icon, colours, link) by slot.
 */
export function CommunityWidget() {
  const c = useSiteContent(layoutCommunity);
  const [open, setOpen] = useState(false);
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });
  const settings = unwrapItem<SiteSettings>(data);
  const social = settings?.socialLinks ?? {};

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={open ? "Close chat menu" : c.buttonLabel}
          className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-linear-to-br from-primary to-accent-purple text-white shadow-elevate transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="end"
        sideOffset={12}
        className="w-[min(22rem,calc(100vw-2.5rem))] rounded-2xl p-0"
      >
        <CommunityPanel content={c} social={social} onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

/** The "Join Our Groups" panel (also the admin CMS preview). */
export function CommunityPanel({
  content: c,
  social,
  onClose,
}: {
  content: CommunityContent;
  social: Record<string, string>;
  onClose: () => void;
}) {
  const items = communityItems(social);
  return (
    <>
      <div className="flex items-center gap-3 px-5 pb-3 pt-5">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-linear-to-br from-primary to-accent-purple text-white">
          <Users className="h-4.5 w-4.5" />
        </span>
        <h2 className="flex-1 font-display text-lg font-bold">{c.title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      <div className="space-y-2.5 px-5 pb-4">
        {c.items.map(({ slot, title, subtitle }) => {
          const item = items[slot];
          const ready = Boolean(item.href || item.to);
          const body = (
            <>
              <span
                className={cn(
                  "grid h-11 w-11 shrink-0 place-items-center rounded-full text-white",
                  item.iconClass,
                )}
              >
                <item.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {ready ? subtitle : c.comingSoon}
                </span>
              </span>
              {ready && (
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              )}
            </>
          );
          const className = cn(
            "group flex items-center gap-3 rounded-xl p-3 transition-colors",
            item.rowClass,
            ready ? item.hoverClass : "opacity-70",
          );
          // No link saved yet in admin Settings: shown, but not clickable.
          if (!ready) {
            return (
              <div key={item.key} aria-disabled="true" className={className}>
                {body}
              </div>
            );
          }
          return item.to ? (
            <Link key={item.key} to={item.to} className={className} onClick={onClose}>
              {body}
            </Link>
          ) : (
            <a
              key={item.key}
              href={item.href}
              target={item.href?.startsWith("mailto:") ? undefined : "_blank"}
              rel="noopener noreferrer"
              className={className}
            >
              {body}
            </a>
          );
        })}
      </div>

      <p className="border-t px-5 py-3 text-center text-xs text-muted-foreground">{c.note}</p>
    </>
  );
}
