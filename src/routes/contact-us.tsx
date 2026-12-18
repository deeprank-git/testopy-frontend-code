import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { Reveal } from "@/components/brand/motion";
import { ContactHero } from "@/components/site/contact/ContactHero";
import { ContactCards } from "@/components/site/contact/ContactCards";
import { ContactForm } from "@/components/site/contact/ContactForm";
import { ContactFaqs } from "@/components/site/contact/ContactFaqs";
import { prefetchSiteContent } from "@/lib/cms/query";
import { CONTACT_SECTIONS } from "@/lib/cms/sections/contact";
import { withCanonical } from "@/lib/page-meta";

// The page's sections live in components/site/contact/; their text is edited
// in the admin CMS (lib/cms/sections/contact.ts).

export const Route = createFileRoute("/contact-us")({
  // So the server sends the CMS-edited text with the HTML.
  loader: ({ context: { queryClient } }) => prefetchSiteContent(queryClient, CONTACT_SECTIONS),
  head: () =>
    withCanonical("/contact-us", {
      meta: [
        { title: "Contact Us - Testopy" },
        {
          name: "description",
          content: "Questions about Testopy? Send us a message and our team will get back to you.",
        },
        { property: "og:title", content: "Contact Testopy" },
        {
          property: "og:description",
          content: "Send us a message and our team will get back to you.",
        },
      ],
    }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <SiteShell>
      <ContactHero />

      <section className="container mx-auto px-4 pb-16 lg:px-6 lg:pb-24">
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8">
          <ContactCards />
          <Reveal delay={0.08}>
            <ContactForm />
          </Reveal>
        </div>
      </section>

      <ContactFaqs />
    </SiteShell>
  );
}
