// Preview helpers for the site-wide sections (see previews.tsx).
import { useQuery } from "@tanstack/react-query";
import { AnnouncementBarView } from "@/components/site/AnnouncementBar";
import { CommunityPanel } from "@/components/site/CommunityWidget";
import { unwrapItem } from "@/lib/api-unwrap";
import { isAnnouncementVisible } from "@/lib/cms/announcement";
import type { announcementBar } from "@/lib/cms/sections/announcement";
import type { layoutCommunity } from "@/lib/cms/sections/layout";
import type { SectionContent } from "@/lib/cms/types";
import { getSettings } from "@/services/settingService";

/** The bar as it would look, plus why visitors don't see it right now. */
export function AnnouncementPreview({
  content: c,
}: {
  content: SectionContent<typeof announcementBar>;
}) {
  const showing = isAnnouncementVisible(c, new Date(), null);
  const why = !c.enabled
    ? 'Hidden: "Show the bar" is off.'
    : !c.text.trim()
      ? "Hidden: add some text."
      : !showing
        ? "Hidden today: it's outside the dates you set."
        : "Showing on every page now.";
  return (
    <div className="space-y-3">
      {c.text.trim() ? (
        <AnnouncementBarView content={c} onClose={() => {}} />
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">No text yet.</p>
      )}
      <p className="text-center text-xs text-muted-foreground">{why}</p>
    </div>
  );
}

/** The open "Join Our Groups" panel, with the group links from Settings. */
export function CommunityPreview({ content }: { content: SectionContent<typeof layoutCommunity> }) {
  const { data } = useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });
  const social = unwrapItem<{ socialLinks?: Record<string, string> }>(data)?.socialLinks ?? {};
  return (
    <div className="ml-auto w-[min(22rem,100%)] rounded-2xl border border-border bg-popover shadow-elevate">
      <CommunityPanel content={content} social={social} onClose={() => {}} />
    </div>
  );
}
