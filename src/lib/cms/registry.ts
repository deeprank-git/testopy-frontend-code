// Every CMS section, in admin display order. Section definitions live in
// ./sections/<page>.ts (added page by page); register each one here.
// registry.test.ts checks the rules every section must follow.
import type { CmsPage, SectionDef } from "./types";
import { HOME_SECTIONS } from "./sections/home";
import { ABOUT_SECTIONS } from "./sections/about";
import { CONTACT_SECTIONS } from "./sections/contact";
import { LISTING_SECTIONS } from "./sections/listings";
import { AUTH_SECTIONS } from "./sections/auth";
import { SEO_SECTIONS } from "./sections/seo";
import { LAYOUT_SECTIONS } from "./sections/layout";
import { ANNOUNCEMENT_SECTIONS } from "./sections/announcement";
import { SYSTEM_SECTIONS } from "./sections/system";

export const SECTIONS: SectionDef[] = [
  ...HOME_SECTIONS,
  ...ABOUT_SECTIONS,
  ...CONTACT_SECTIONS,
  ...LISTING_SECTIONS,
  ...AUTH_SECTIONS,
  ...LAYOUT_SECTIONS,
  ...ANNOUNCEMENT_SECTIONS,
  ...SYSTEM_SECTIONS,
  ...SEO_SECTIONS,
];

/** Admin CMS tabs, in order. "Legal & Pages" and "Emails" are added by the list route. */
export const CMS_TABS: { id: CmsPage; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
  { id: "listings", label: "Listing pages" },
  { id: "auth", label: "Login/Signup" },
  { id: "layout", label: "Header & Footer" },
  { id: "announcement", label: "Announcement" },
  { id: "system", label: "System pages" },
  // No sections: the tab links to the Pages screen (legal and other pages).
  { id: "legal", label: "Legal & Pages" },
  { id: "seo", label: "SEO" },
  // Sections come from the backend (lib/cms/email-sections.ts).
  { id: "emails", label: "Emails" },
];

const BY_KEY = new Map(SECTIONS.map((s) => [s.key, s]));

export const sectionByKey = (key: string): SectionDef | undefined => BY_KEY.get(key);
