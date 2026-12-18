// Optional FAQ block at the end of the home page (admin CMS "home.faqs").
// Off by default, so the home page is unchanged until an admin turns it on.
import { FaqList } from "@/components/site/FaqList";
import { useSiteContent } from "@/lib/cms/query";
import { homeFaqs } from "@/lib/cms/sections/home";
import type { SectionContent } from "@/lib/cms/types";
import { HomeSection } from "./HomeCards";

export function HomeFaqs() {
  return <HomeFaqsView content={useSiteContent(homeFaqs)} />;
}

export function HomeFaqsView({ content: c }: { content: SectionContent<typeof homeFaqs> }) {
  const items = c.items.filter((i) => i.question.trim());
  if (!c.show || items.length === 0) return null;
  return (
    <HomeSection title={c.heading}>
      <FaqList items={items} className="mx-auto max-w-3xl" />
    </HomeSection>
  );
}
