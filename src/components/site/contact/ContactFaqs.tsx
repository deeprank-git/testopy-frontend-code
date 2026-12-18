import { Reveal } from "@/components/brand/motion";
import { FaqList } from "@/components/site/FaqList";
import { useSiteContent } from "@/lib/cms/query";
import { contactFaqs } from "@/lib/cms/sections/contact";
import type { SectionContent } from "@/lib/cms/types";

// The FAQ section of Contact Us. Text: admin CMS "contact.faqs".

export function ContactFaqs() {
  return <ContactFaqsView content={useSiteContent(contactFaqs)} />;
}

export function ContactFaqsView({ content: c }: { content: SectionContent<typeof contactFaqs> }) {
  const items = c.items.filter((i) => i.question.trim());
  if (items.length === 0) return null;
  return (
    <section className="border-t border-border/70 bg-card/40">
      <div className="container mx-auto px-4 py-16 lg:px-6 lg:py-20">
        <Reveal className="mx-auto max-w-3xl">
          <h2 className="type-display-md text-center text-foreground">{c.heading}</h2>
          <FaqList items={items} className="mt-10" />
        </Reveal>
      </div>
    </section>
  );
}
