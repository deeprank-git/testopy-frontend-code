import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { AboutHero } from "@/components/site/about/AboutHero";
import { AboutImpact } from "@/components/site/about/AboutImpact";
import { AboutStory } from "@/components/site/about/AboutStory";
import { AboutMissionVision } from "@/components/site/about/AboutMissionVision";
import { AboutFounder } from "@/components/site/about/AboutFounder";
import { AboutFeatures } from "@/components/site/about/AboutFeatures";
import { AboutCta } from "@/components/site/about/AboutCta";
import { prefetchSiteContent } from "@/lib/cms/query";
import { ABOUT_SECTIONS } from "@/lib/cms/sections/about";
import { withCanonical } from "@/lib/page-meta";
import { seoMeta } from "@/lib/site-seo";
import { cachedSeo } from "@/lib/cms/seo";
import { seoAbout } from "@/lib/cms/sections/seo";

// The page's sections live in components/site/about/; their text is edited in
// the admin CMS (lib/cms/sections/about.ts).

export const Route = createFileRoute("/about-us")({
  // So the server sends the CMS-edited text with the HTML.
  loader: async ({ context: { queryClient } }) => {
    await prefetchSiteContent(queryClient, [...ABOUT_SECTIONS, seoAbout]);
    return cachedSeo(queryClient, seoAbout.key);
  },
  // Search title and description from CMS → SEO when saved (lib/cms/seo.ts).
  head: ({ loaderData }) =>
    withCanonical("/about-us", {
      meta: seoMeta(loaderData, {
        title: seoAbout.fields.title.default,
        description: seoAbout.fields.description.default,
        og: {
          title: "About Testopy",
          description: "Every aspirant deserves a fair chance to succeed.",
        },
      }),
    }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteShell>
      <AboutHero />
      <AboutImpact />
      <AboutStory />
      <AboutMissionVision />
      <AboutFounder />
      <AboutFeatures />
      <AboutCta />
    </SiteShell>
  );
}
