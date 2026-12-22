// Section key -> how to preview it in the admin editor. Each entry renders the
// same View component the public site uses, with the resolved form content
// (resolveSection(def, fromForm(def, form))), so the preview is the real thing.
// Each page's stage adds its sections here.
import type { ReactNode } from "react";
import { HomeHeroView } from "@/components/site/home/HomeHero";
import { CardImagesPreview, HomeSectionsPreview, OffWhenHidden } from "./HomePreviews";
import { AnnouncementPreview, CommunityPreview } from "./LayoutPreviews";
import {
  CurrentAffairsPreview,
  ExamInfoPreview,
  ExamsPreview,
  StudyMaterialPreview,
  TypingTestPreview,
} from "./ListingPreviews";
import { AuthFormsPreview, AuthPanelPreview } from "./AuthPreviews";
import { SeoSectionPreview } from "./SeoPreviews";
import { SEO_PATHS } from "@/lib/cms/sections/seo";
import { NavbarView } from "@/components/site/Navbar";
import { FooterView } from "@/components/site/Footer";
import { MaintenanceScreen } from "@/components/site/MaintenanceGate";
import { ErrorView, NotFoundView } from "@/components/site/SystemPages";
import { HomeFaqsView } from "@/components/site/home/HomeFaqs";
import { HomeTestimonialsView } from "@/components/site/home/HomeTestimonials";
import { AboutHeroView } from "@/components/site/about/AboutHero";
import { AboutImpactView } from "@/components/site/about/AboutImpact";
import { AboutStoryView } from "@/components/site/about/AboutStory";
import { AboutMissionVisionView } from "@/components/site/about/AboutMissionVision";
import { AboutFounderView } from "@/components/site/about/AboutFounder";
import { AboutFeaturesView } from "@/components/site/about/AboutFeatures";
import { AboutCtaView } from "@/components/site/about/AboutCta";
import { ContactHeroView } from "@/components/site/contact/ContactHero";
import { ContactCardsView } from "@/components/site/contact/ContactCards";
import { ContactFormView } from "@/components/site/contact/ContactForm";
import { ContactFaqsView } from "@/components/site/contact/ContactFaqs";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each entry knows its own section type
export const PREVIEWS: Record<string, (content: any) => ReactNode> = {
  // The hero tucks under the site's navbar (negative top margin): leave the
  // navbar's height above it so its top isn't cut off.
  "home.hero": (c) => (
    <div className="pt-16 lg:pt-[72px]">
      <HomeHeroView content={c} />
    </div>
  ),
  "home.sections": (c) => <HomeSectionsPreview content={c} />,
  "home.faqs": (c) => (
    <OffWhenHidden show={c.show}>
      <HomeFaqsView content={c} />
    </OffWhenHidden>
  ),
  "home.cardImages": (c) => <CardImagesPreview content={c} />,
  "home.testimonials": (c) => (
    <OffWhenHidden show={c.show}>
      <HomeTestimonialsView content={c} />
    </OffWhenHidden>
  ),

  "about.hero": (c) => <AboutHeroView content={c} />,
  "about.impact": (c) => <AboutImpactView content={c} />,
  "about.story": (c) => <AboutStoryView content={c} />,
  "about.missionVision": (c) => <AboutMissionVisionView content={c} />,
  "about.founder": (c) => <AboutFounderView content={c} />,
  "about.features": (c) => <AboutFeaturesView content={c} />,
  "about.cta": (c) => <AboutCtaView content={c} />,

  "contact.hero": (c) => <ContactHeroView content={c} />,
  "contact.cards": (c) => <ContactCardsView content={c} />,
  "contact.form": (c) => <ContactFormView content={c} />,
  "contact.faqs": (c) => <ContactFaqsView content={c} />,

  "listings.exams": (c) => <ExamsPreview content={c} />,
  "listings.currentAffairs": (c) => <CurrentAffairsPreview content={c} />,
  "listings.studyMaterial": (c) => <StudyMaterialPreview content={c} />,
  "listings.typingTest": (c) => <TypingTestPreview content={c} />,
  "listings.examInfo": (c) => <ExamInfoPreview content={c} />,

  "auth.panel": (c) => <AuthPanelPreview content={c} />,
  "auth.forms": (c) => <AuthFormsPreview content={c} />,

  "layout.navbar": (c) => <NavbarView content={c} />,
  "layout.footer": (c) => <FooterView content={c} />,
  "layout.community": (c) => <CommunityPreview content={c} />,
  announcement: (c) => <AnnouncementPreview content={c} />,

  "system.maintenance": (c) => <MaintenanceScreen content={c} showSignIn />,
  "system.notFound": (c) => <NotFoundView content={c} />,
  "system.error": (c) => <ErrorView content={c} onRetry={() => {}} />,
};

// One SEO preview per page section (seo.about, seo.contact, ...).
for (const key of Object.keys(SEO_PATHS))
  PREVIEWS[key] = (c) => <SeoSectionPreview sectionKey={key} content={c} />;
