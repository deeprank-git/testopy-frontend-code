// CMS sections for About Us (src/routes/about-us.tsx, components/site/about/).
// Every default is today's built-in text. The hero's sample test screen and
// the live numbers (GET /api/stats) stay in code.
import { defineSection } from "../types";

export const aboutHero = defineSection({
  key: "about.hero",
  label: "Hero",
  page: "about",
  description: "The headline and buttons at the top of About Us.",
  fields: {
    eyebrow: { type: "text", label: "Small line above", default: "About Testopy", maxLength: 60 },
    titleBefore: {
      type: "text",
      label: "Headline: start",
      default: "Every aspirant deserves a",
      maxLength: 80,
    },
    titleHighlight: {
      type: "text",
      label: "Headline: highlighted words",
      default: "fair chance",
      maxLength: 60,
    },
    titleAfter: { type: "text", label: "Headline: end", default: "to succeed.", maxLength: 80 },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      default:
        "Testopy brings everything aspirants need to prepare smarter, practice better and move closer to their dream careers.",
      maxLength: 300,
    },
    primaryCta: { type: "text", label: "Main button", default: "Explore Exams", maxLength: 40 },
    secondaryCta: { type: "text", label: "Second button", default: "Contact Us", maxLength: 40 },
    image: {
      type: "image",
      label: "Picture on the right",
      help: "Leave empty for the built-in drawing (a sample test with exam logos).",
      default: "",
    },
    imageAlt: {
      type: "text",
      label: "Picture description (for screen readers)",
      help: "Only used with your own picture.",
      default: "",
      maxLength: 160,
    },
  },
});

export const aboutImpact = defineSection({
  key: "about.impact",
  label: "Numbers strip",
  page: "about",
  description: "The labels under the live numbers. The numbers themselves are counted by the site.",
  fields: {
    stats: {
      type: "list",
      label: "Numbers",
      itemLabel: "Number",
      fixed: true, // paired with the stat at slot i in AboutImpact.tsx
      itemFields: { label: { type: "text", label: "Label", default: "", maxLength: 40 } },
      default: [
        { label: "Exams Covered" },
        { label: "Tests Available" },
        { label: "Tests Taken" },
        { label: "Current Affairs Articles" },
        { label: "Registered Aspirants" },
      ],
    },
  },
});

export const aboutStory = defineSection({
  key: "about.story",
  label: "Our story",
  page: "about",
  fields: {
    eyebrow: { type: "text", label: "Small line above", default: "Our story", maxLength: 60 },
    heading: {
      type: "text",
      label: "Heading",
      default: "Built from an aspirant's struggle.",
      maxLength: 120,
    },
    paragraphs: {
      type: "list",
      label: "Paragraphs",
      itemLabel: "Paragraph",
      maxItems: 10,
      itemFields: { text: { type: "longText", label: "Text", default: "", maxLength: 1500 } },
      default: [
        {
          text: "Preparing for a government job often means juggling mock tests on one website, previous year papers on another, and current affairs, study material and typing practice somewhere else.",
        },
        {
          text: "Testopy was built to end that search. Everything an aspirant needs now lives in one place, so the hours go into preparing, not hunting for resources.",
        },
      ],
    },
    captionTitle: {
      type: "text",
      label: "Photo caption: heading",
      default: "One place for",
      maxLength: 40,
    },
    captionItems: {
      type: "list",
      label: "Photo caption: items",
      itemLabel: "Item",
      maxItems: 12,
      itemFields: { label: { type: "text", label: "Item", default: "", maxLength: 40 } },
      default: [
        { label: "Mock tests" },
        { label: "Previous year papers" },
        { label: "Current affairs" },
        { label: "Study material" },
        { label: "Typing practice" },
        { label: "Exam alerts" },
      ],
    },
    photo: {
      type: "image",
      label: "Photo",
      default: "/images/cards/exam-1-960.webp",
    },
    photoAlt: {
      type: "text",
      label: "Photo description (for screen readers)",
      default: "Rows of empty desks in an examination hall",
      maxLength: 160,
    },
  },
});

export const aboutMissionVision = defineSection({
  key: "about.missionVision",
  label: "Mission & vision",
  page: "about",
  fields: {
    missionTitle: { type: "text", label: "Mission: title", default: "Our mission", maxLength: 40 },
    missionText: {
      type: "longText",
      label: "Mission: text",
      default:
        "To make quality test preparation accessible to every aspirant across India and empower them with the right tools, practice and support to crack government exams.",
      maxLength: 400,
    },
    visionTitle: { type: "text", label: "Vision: title", default: "Our vision", maxLength: 40 },
    visionText: {
      type: "longText",
      label: "Vision: text",
      default:
        "To be the most reliable and innovative platform for government exam preparation and a catalyst in shaping the careers of millions of aspiring individuals.",
      maxLength: 400,
    },
  },
});

export const aboutFounder = defineSection({
  key: "about.founder",
  label: "Founder's message",
  page: "about",
  fields: {
    eyebrow: {
      type: "text",
      label: "Small line above",
      default: "Founder's message",
      maxLength: 60,
    },
    messageHtml: {
      type: "richText",
      label: "Message",
      help: "Bold text is shown as the purple highlight.",
      default:
        "<p>When I was preparing for government exams, I struggled to find a single platform that offered quality content, realistic mock tests, and actionable performance insights - all in one place. That struggle became the seed of Testopy.</p><p>Today, I am proud to see aspirants across India use Testopy to work towards their dreams. Our mission is simple: <strong>give every aspirant the best possible chance to succeed</strong>, regardless of their background or location.</p>",
      maxLength: 4000,
    },
    name: { type: "text", label: "Name", default: "Debabrata Roy", maxLength: 80 },
    role: { type: "text", label: "Role", default: "Founder & CEO, Testopy", maxLength: 80 },
    photo: {
      type: "image",
      label: "Photo",
      help: "A portrait (4:5) works best.",
      default: "/docs/founderImage.png",
    },
    photoAlt: {
      type: "text",
      label: "Photo description (for screen readers)",
      default: "Debabrata Roy, Founder & CEO of Testopy",
      maxLength: 160,
    },
  },
});

export const aboutFeatures = defineSection({
  key: "about.features",
  label: "Why Testopy",
  page: "about",
  description: "The heading and the four feature cards.",
  fields: {
    eyebrow: { type: "text", label: "Small line above", default: "Why Testopy", maxLength: 60 },
    heading: {
      type: "text",
      label: "Heading",
      default: "Everything you need, in one place.",
      maxLength: 120,
    },
    items: {
      type: "list",
      label: "Feature cards",
      itemLabel: "Card",
      fixed: true, // paired with FEATURE_ICONS[slot] in AboutFeatures.tsx
      itemFields: {
        title: { type: "text", label: "Title", default: "", maxLength: 60 },
        text: { type: "text", label: "Text", default: "", maxLength: 200 },
      },
      default: [
        { title: "Comprehensive Content", text: "Detailed and exam-focused study material." },
        {
          title: "Exam-Oriented Practice",
          text: "Mock tests and previous year papers designed around exam patterns.",
        },
        {
          title: "Performance Analytics",
          text: "Performance insights to identify strengths and improve weak areas.",
        },
        { title: "Timely Updates", text: "Notifications, exam dates and important alerts." },
      ],
    },
  },
});

export const aboutCta = defineSection({
  key: "about.cta",
  label: "Closing banner",
  page: "about",
  fields: {
    heading: {
      type: "text",
      label: "Heading",
      default: "Your dream job is closer than you think.",
      maxLength: 120,
    },
    text: {
      type: "longText",
      label: "Text",
      default: "Prepare with confidence. Practice with purpose. Take the next step with Testopy.",
      maxLength: 300,
    },
    primaryCta: { type: "text", label: "Main button", default: "Explore Exams", maxLength: 40 },
    signupCta: {
      type: "text",
      label: "Second button (signed out)",
      default: "Create Free Account",
      maxLength: 40,
    },
    dashboardCta: {
      type: "text",
      label: "Second button (signed in)",
      default: "Go to Dashboard",
      maxLength: 40,
    },
  },
});

export const ABOUT_SECTIONS = [
  aboutHero,
  aboutImpact,
  aboutStory,
  aboutMissionVision,
  aboutFounder,
  aboutFeatures,
  aboutCta,
];
