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

// The page's sections live in components/site/about/; their text is edited in
// the admin CMS (lib/cms/sections/about.ts).

const DESCRIPTION =
  "Testopy brings everything government exam aspirants need into one place: mock tests, previous year papers, current affairs, study material, typing practice and exam alerts.";

export const Route = createFileRoute("/about-us")({
  // So the server sends the CMS-edited text with the HTML.
  loader: ({ context: { queryClient } }) => prefetchSiteContent(queryClient, ABOUT_SECTIONS),
  head: () =>
    withCanonical("/about-us", {
      meta: [
        { title: "About Us - Testopy" },
        { name: "description", content: DESCRIPTION },
        { property: "og:title", content: "About Testopy" },
        {
          property: "og:description",
          content: "Every aspirant deserves a fair chance to succeed.",
        },
      ],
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
