// CMS sections for the home page (src/routes/index.tsx, components/site/home/).
// Every default is today's built-in text, copied exactly.
import { defineSection } from "../types";
import { CONTACT_FAQ_DEFAULTS } from "./contact";
import { CARD_IMAGE_SLOTS } from "@/lib/card-images";

export const homeHero = defineSection({
  key: "home.hero",
  label: "Hero",
  page: "home",
  description: "The big headline and buttons at the top of the home page.",
  fields: {
    titleBefore: {
      type: "text",
      label: "Headline: start",
      default: "Your Journey to a",
      maxLength: 80,
    },
    titleHighlight: {
      type: "text",
      label: "Headline: highlighted words",
      default: "Government Job",
      maxLength: 60,
    },
    titleAfter: { type: "text", label: "Headline: end", default: "Starts Here", maxLength: 80 },
    // "Prepare. Practice. Succeed.": three words, each with its own colour.
    tagline1: { type: "text", label: "Tagline: word 1", default: "Prepare.", maxLength: 30 },
    tagline2: {
      type: "text",
      label: "Tagline: word 2 (grey)",
      default: "Practice.",
      maxLength: 30,
    },
    tagline3: {
      type: "text",
      label: "Tagline: word 3 (purple)",
      default: "Succeed.",
      maxLength: 30,
    },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      default:
        "Free mock tests, previous year papers, study material, current affairs and everything you need to crack government exams with confidence.",
      maxLength: 300,
    },
    primaryCta: {
      type: "text",
      label: "Main button",
      default: "Start Free Mock Test",
      maxLength: 40,
    },
    secondaryCta: { type: "text", label: "Second button", default: "Explore Exams", maxLength: 40 },
    resourcesTitle: {
      type: "text",
      label: "Resources panel: heading start",
      default: "Explore",
      maxLength: 40,
    },
    resourcesHighlight: {
      type: "text",
      label: "Resources panel: highlighted words",
      default: "More Resources",
      maxLength: 40,
    },
    resourcesSubtitle: {
      type: "text",
      label: "Resources panel: sub-line",
      default: "Everything you need to prepare better, in one place.",
      maxLength: 120,
    },
    resourcesImage: {
      type: "image",
      label: "Resources panel: picture",
      default: "/images/home/resources-books.webp",
    },
    backgroundImage: {
      type: "image",
      label: "Background picture",
      help: "Leave empty for the built-in soft purple background. A picture is shown faded, so the headline stays readable.",
      default: "",
    },
    tiles: {
      type: "list",
      label: "Quick tiles",
      itemLabel: "Tile",
      help: "Each tile keeps its own link and icon. Hide a tile to remove it from the panel.",
      fixed: true, // each tile is paired with RESOURCES[slot] (link + icon) in HomeHero.tsx
      itemFields: {
        title: { type: "text", label: "Title", default: "", maxLength: 40 },
        subtitle: { type: "text", label: "Subtitle", default: "", maxLength: 40 },
      },
      default: [
        { title: "Previous Papers", subtitle: "PYQ practice" },
        { title: "Study Material", subtitle: "Papers & notes" },
        { title: "Typing Tests", subtitle: "Speed practice" },
        { title: "Current Affairs", subtitle: "Daily updates" },
      ],
    },
  },
});

const heading = (label: string, value: string) =>
  ({ type: "text", label, default: value, maxLength: 80 }) as const;
const subline = (label: string, value: string) =>
  ({ type: "text", label, default: value, maxLength: 160 }) as const;

export const homeSections = defineSection({
  key: "home.sections",
  label: "Section headings",
  page: "home",
  description:
    'The titles, sub-lines and "Explore all" cards of the rows below the hero. Rows with nothing to show stay hidden.',
  fields: {
    viewAll: { type: "text", label: '"View all" link', default: "View all", maxLength: 30 },

    examsTitle: heading("All Exams: title", "All Exams"),
    examsSubtitle: subline(
      "All Exams: sub-line",
      "Pick your exam to see its mock tests, previous papers and syllabus.",
    ),
    examsViewAll: heading("All Exams: button", "View All Exams"),
    examsExploreAll: {
      type: "text",
      label: "All Exams: last tile",
      help: "{count} is replaced by the number of exams.",
      default: "Explore all {count} exams",
      maxLength: 60,
    },

    mocksTitle: heading("Mock tests: title", "Popular Mock Tests"),
    mocksSubtitle: subline(
      "Mock tests: sub-line",
      "Full-length tests in the real exam pattern, most attempted first.",
    ),
    mocksExploreTitle: heading("Mock tests: explore card title", "Explore all mock tests"),
    mocksExploreSubtitle: subline(
      "Mock tests: explore card text",
      "Full-length tests for every exam",
    ),

    typingTitle: heading("Typing tests: title", "Latest Typing Tests"),
    typingSubtitle: subline(
      "Typing tests: sub-line",
      "Practise for skill tests in English, Hindi and Bengali.",
    ),
    typingExploreTitle: heading("Typing tests: explore card title", "Explore all typing tests"),
    typingExploreSubtitle: subline(
      "Typing tests: explore card text",
      "English, Hindi and Bengali passages",
    ),

    studyTitle: heading("Study material: title", "Study Material"),
    studySubtitle: subline(
      "Study material: sub-line",
      "Question papers, notes and practice sets to download.",
    ),
    studyExploreTitle: heading("Study material: explore card title", "Explore all study material"),
    studyExploreSubtitle: subline(
      "Study material: explore card text",
      "Question papers, notes and study material",
    ),
    studySampleTitle: heading(
      "Study material: sample card title (shown until PDFs are uploaded)",
      "Previous Year Papers & Notes",
    ),
    studySampleText: subline(
      "Study material: sample card text",
      "New study material is being added.",
    ),
    studySampleButton: heading("Study material: sample card button", "Browse study material"),

    currentAffairsTitle: heading("Current affairs: title", "Current Affairs"),
    currentAffairsSubtitle: subline(
      "Current affairs: sub-line",
      "Daily news that matters for government exams.",
    ),
    currentAffairsExploreTitle: heading(
      "Current affairs: explore card title",
      "Explore all current affairs",
    ),
    currentAffairsExploreSubtitle: subline(
      "Current affairs: explore card text",
      "Daily news for exam preparation",
    ),

    papersTitle: heading("Previous papers: title", "Previous Year Papers"),
    papersSubtitle: subline(
      "Previous papers: sub-line",
      "Actual papers from past exams, attempted like a real test.",
    ),
    papersExploreTitle: heading(
      "Previous papers: explore card title",
      "Explore all previous papers",
    ),
    papersExploreSubtitle: subline("Previous papers: explore card text", "SSC, Banking and more"),
  },
});

export const homeFaqs = defineSection({
  key: "home.faqs",
  label: "FAQs",
  page: "home",
  description:
    "A questions-and-answers block at the end of the home page. Off until you turn it on.",
  fields: {
    show: { type: "bool", label: "Show on the home page", default: false },
    heading: {
      type: "text",
      label: "Heading",
      default: "Questions? We have answers.",
      maxLength: 80,
    },
    items: {
      type: "list",
      label: "Questions",
      itemLabel: "Question",
      maxItems: 30,
      itemFields: {
        question: { type: "text", label: "Question", default: "", maxLength: 200 },
        answerHtml: { type: "richText", label: "Answer", default: "", maxLength: 4000 },
      },
      default: CONTACT_FAQ_DEFAULTS,
    },
  },
});

export const homeTestimonials = defineSection({
  key: "home.testimonials",
  label: "Testimonials",
  page: "home",
  description: "Quotes from students at the end of the home page. Off until you turn it on.",
  fields: {
    show: { type: "bool", label: "Show on the home page", default: false },
    heading: {
      type: "text",
      label: "Heading",
      default: "What aspirants say",
      maxLength: 80,
    },
    items: {
      type: "list",
      label: "Testimonials",
      itemLabel: "Testimonial",
      maxItems: 30,
      itemFields: {
        quote: { type: "longText", label: "Quote", default: "", maxLength: 600 },
        name: { type: "text", label: "Name", default: "", maxLength: 80 },
        role: {
          type: "text",
          label: "Role or exam",
          help: 'For example "Cleared SSC CGL 2025".',
          default: "",
          maxLength: 80,
        },
        avatar: { type: "image", label: "Photo", default: "" },
      },
      default: [],
    },
  },
});

/** Every home-page section, for the route loader's prefetch. */
export const homeCardImages = defineSection({
  key: "home.cardImages",
  label: "Card images",
  page: "home",
  description:
    "The banner photos on the home page's test cards. Each card picks one from its set; hide a photo to stop using it.",
  fields: {
    items: {
      type: "list",
      label: "Photos",
      help: "In sets: general exams (4), banking (4), civil services (3), railways (3), then typing in English, Hindi and Bengali (3 each). A wide picture (2:1) works best.",
      itemLabel: "Photo",
      fixed: true,
      itemFields: {
        alt: {
          type: "text",
          label: "Description (for screen readers)",
          default: "",
          maxLength: 160,
        },
        image: { type: "image", label: "Photo", default: "" },
      },
      // Alt first: the editor titles each slot with its first text.
      default: CARD_IMAGE_SLOTS.map((s) => ({ alt: s.image.alt, image: s.image.src })),
    },
  },
});

export const HOME_SECTIONS = [homeHero, homeSections, homeFaqs, homeTestimonials, homeCardImages];
