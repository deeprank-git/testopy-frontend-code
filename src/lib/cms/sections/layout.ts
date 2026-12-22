// CMS sections shown on every public page: navbar, footer and the "Join Our
// Groups" chat widget. Every default is today's built-in text. Links, icons
// and the social / group URLs (admin Settings) stay in code.
import { defineSection } from "../types";

const t = (label: string, value: string, maxLength = 40) =>
  ({ type: "text", label, default: value, maxLength }) as const;
const links = (label: string, labels: string[]) =>
  ({
    type: "list",
    label,
    itemLabel: "Link",
    help: "Each link keeps its own page. Hide a link to remove it.",
    fixed: true,
    itemFields: { label: { type: "text", label: "Label", default: "", maxLength: 40 } },
    default: labels.map((l) => ({ label: l })),
  }) as const;

export const layoutNavbar = defineSection({
  key: "layout.navbar",
  label: "Navbar",
  page: "layout",
  description: "The main menu at the top of every page (and the phone menu).",
  fields: {
    entries: {
      type: "list",
      label: "Menu entries",
      itemLabel: "Entry",
      help: "Each entry keeps its own page and icon. The hint shows in the phone menu. Hide an entry to remove it from both menus.",
      fixed: true, // paired with NAV_LINKS[slot] in Navbar.tsx
      itemFields: {
        label: { type: "text", label: "Label", default: "", maxLength: 30 },
        hint: { type: "text", label: "Hint (phone menu)", default: "", maxLength: 60 },
      },
      default: [
        { label: "Home", hint: "Start here" },
        { label: "Exams", hint: "Every exam, by category" },
        { label: "Current Affairs", hint: "Daily exam-ready news" },
        { label: "Study Material", hint: "Papers, notes & PDFs" },
        { label: "Typing Test", hint: "English · Hindi · Bengali" },
        { label: "About Us", hint: "Our story" },
        { label: "Contact Us", hint: "Questions, feedback & support" },
      ],
    },
    searchLabel: t("Search button", "Search"),
    loginLabel: t("Log in button", "Log in"),
    signupLabel: t("Sign up button", "Sign up free"),
    dashboardLabel: t("Account menu: Dashboard", "Dashboard"),
    profileLabel: t("Account menu: Profile", "Profile"),
    signOutLabel: t("Account menu: Sign out", "Sign out"),
    profileSettingsLabel: t("Phone menu: profile card line", "Profile & settings"),
  },
});

export const layoutFooter = defineSection({
  key: "layout.footer",
  label: "Footer",
  page: "layout",
  description:
    "The footer on every page. Social links and the contact email are in admin Settings.",
  fields: {
    blurb: {
      type: "longText",
      label: "About line under the logo",
      default:
        "Testopy helps government job aspirants prepare smarter - free mock tests, previous year papers, daily current affairs, study material and typing practice, all in one place.",
      maxLength: 400,
    },
    contactHeading: t("Contact box: line above the email", "Questions or feedback?", 60),
    practiceTitle: t("Column 1: heading", "Practice"),
    practiceLinks: links("Column 1: links", [
      "Mock Tests",
      "Previous Year Papers",
      "Typing Tests",
      "Study Material",
    ]),
    informedTitle: t("Column 2: heading", "Stay informed"),
    informedLinks: links("Column 2: links", ["Current Affairs", "Exam Alerts", "All Exams"]),
    companyTitle: t("Column 3: heading", "Company"),
    companyLinks: links("Column 3: links", [
      "About Us",
      "Contact",
      "Privacy Policy",
      "Terms & Conditions",
    ]),
    categoriesTitle: t("Column 4: heading (exam categories)", "Exam categories"),
    categoriesViewAll: t('Column 4: "View all" link', "View all"),
    copyright: {
      type: "text",
      label: "Copyright line",
      help: "{year} is replaced by the current year.",
      default: "© {year} Testopy. All rights reserved.",
      maxLength: 120,
    },
    bottomLinks: links("Bottom links", ["Privacy", "Terms", "Contact"]),
  },
});

export const layoutCommunity = defineSection({
  key: "layout.community",
  label: '"Join Our Groups" button',
  page: "layout",
  description:
    "The round chat button at the bottom right. The WhatsApp and Telegram links are in admin Settings.",
  fields: {
    title: t("Panel heading", "Join Our Groups", 60),
    items: {
      type: "list",
      label: "Rows",
      itemLabel: "Row",
      fixed: true, // paired with COMMUNITY_ITEMS[slot] in CommunityWidget.tsx
      itemFields: {
        title: { type: "text", label: "Title", default: "", maxLength: 40 },
        subtitle: { type: "text", label: "Sub-line", default: "", maxLength: 60 },
      },
      default: [
        { title: "WhatsApp Channel", subtitle: "Study updates • Exam alerts" },
        { title: "Telegram Group", subtitle: "Instant updates • Quick discussions" },
        { title: "Contact Us", subtitle: "Questions? Our team is here to help" },
      ],
    },
    comingSoon: t("Sub-line for a group with no link yet", "Coming soon"),
    note: t("Line at the bottom", "Join any or all groups to stay connected!", 120),
    buttonLabel: t("Button name for screen readers", "Join our groups"),
  },
});

export const LAYOUT_SECTIONS = [layoutNavbar, layoutFooter, layoutCommunity];
