// CMS sections for the listing pages: the hero line and the empty states of
// /exams, /current-affairs, /study-material, /typing-test and /exam-info.
// Every default is today's built-in text, copied exactly. Each route
// prefetches its own section in its loader. Error messages stay in code.
import { defineSection } from "../types";

const searchHelp = "Shown in the empty search box.";

export const listingsExams = defineSection({
  key: "listings.exams",
  label: "Exams",
  page: "listings",
  description: "The top of the Exams page and what it says when no exam matches.",
  fields: {
    eyebrow: { type: "text", label: "Small line above", default: "Exam discovery", maxLength: 40 },
    titleBefore: {
      type: "text",
      label: "Headline: start",
      default: "Every government exam,",
      maxLength: 80,
    },
    titleHighlight: {
      type: "text",
      label: "Headline: highlighted end",
      default: "organised.",
      maxLength: 40,
    },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      default:
        "Pick a category, find your exam and open its syllabus, dates and free practice tests.",
      maxLength: 300,
    },
    searchPlaceholder: {
      type: "text",
      label: "Search box hint",
      help: searchHelp,
      default: "Search 1,500+ exams - e.g. SSC CGL, IBPS PO, RRB NTPC",
      maxLength: 100,
    },
    featuredTitle: {
      type: "text",
      label: "Featured exams heading",
      default: "Start with these",
      maxLength: 40,
    },
    emptyNone: {
      type: "text",
      label: "No exams in the category",
      default: "No exams available yet.",
      maxLength: 100,
    },
    emptyNoMatch: {
      type: "text",
      label: "No exams match the search",
      default: "No exams match your search.",
      maxLength: 100,
    },
    emptySearchTip: {
      type: "text",
      label: "Search tip (under that)",
      default: "Try a shorter name, like “CGL” or “PO”.",
      maxLength: 120,
    },
  },
});

export const listingsCurrentAffairs = defineSection({
  key: "listings.currentAffairs",
  label: "Current Affairs",
  page: "listings",
  description: "The masthead of Current Affairs and its empty lists.",
  fields: {
    title: { type: "text", label: "Headline", default: "Current Affairs", maxLength: 60 },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      default:
        "Exam-relevant news, organised by topic and state - updated daily for SSC, Banking, Railways, UPSC and State PSC aspirants.",
      maxLength: 300,
    },
    searchPlaceholder: {
      type: "text",
      label: "Search box hint",
      help: searchHelp,
      default: "Search news…",
      maxLength: 60,
    },
    emptyTitle: {
      type: "text",
      label: "No stories: heading",
      default: "No stories found",
      maxLength: 80,
    },
    emptyText: {
      type: "text",
      label: "No stories: line",
      default: "Try another topic or a different search.",
      maxLength: 160,
    },
    savedEmptyTitle: {
      type: "text",
      label: "No saved stories: heading",
      default: "No saved stories yet",
      maxLength: 80,
    },
    savedEmptyText: {
      type: "text",
      label: "No saved stories: line",
      default: "Tap the bookmark on any story to keep it here.",
      maxLength: 160,
    },
  },
});

export const listingsStudyMaterial = defineSection({
  key: "listings.studyMaterial",
  label: "Study Material",
  page: "listings",
  description: "The top of Study Material and what it says when nothing matches.",
  fields: {
    eyebrow: { type: "text", label: "Small line above", default: "Digital library", maxLength: 40 },
    title: {
      type: "text",
      label: "Headline",
      default: "Study material, beautifully organised.",
      maxLength: 80,
    },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      default:
        "Previous year papers, practice sets, notes and syllabus PDFs in English, Hindi and Bengali - preview online or download free.",
      maxLength: 300,
    },
    searchPlaceholder: {
      type: "text",
      label: "Search box hint",
      help: searchHelp,
      default: "Search by title, subject, exam…",
      maxLength: 80,
    },
    emptyTitle: {
      type: "text",
      label: "Nothing matches: heading",
      default: "No study material matches your filters",
      maxLength: 100,
    },
    emptyText: {
      type: "text",
      label: "Nothing matches: line",
      default: "Try a different search or clear the filters.",
      maxLength: 160,
    },
    clearLabel: {
      type: "text",
      label: "Nothing matches: button",
      default: "Clear filters",
      maxLength: 40,
    },
  },
});

export const listingsTypingTest = defineSection({
  key: "listings.typingTest",
  label: "Typing Test",
  page: "listings",
  description: "The top of Typing Test and what it says when no test matches.",
  fields: {
    eyebrow: { type: "text", label: "Small line above", default: "Typing lab", maxLength: 40 },
    title: {
      type: "text",
      label: "Headline",
      help: "A blinking cursor follows it.",
      default: "Practise at exam speed",
      maxLength: 60,
    },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      help: "Hindi and Bengali words are marked for screen readers automatically.",
      default:
        "Real exam passages with live WPM, accuracy and a full error review - in English, हिन्दी and বাংলা.",
      maxLength: 300,
    },
    searchPlaceholder: {
      type: "text",
      label: "Search box hint",
      help: searchHelp,
      default: "Search by title or exam…",
      maxLength: 80,
    },
    emptyTitle: {
      type: "text",
      label: "No tests: heading",
      default: "No typing tests found",
      maxLength: 100,
    },
    emptyText: {
      type: "text",
      label: "No tests: line",
      default: "Try another language or search.",
      maxLength: 160,
    },
    showAllLabel: {
      type: "text",
      label: "No tests: button",
      help: "Shown when a search or language filter is on.",
      default: "Show all tests",
      maxLength: 40,
    },
  },
});

export const listingsExamInfo = defineSection({
  key: "listings.examInfo",
  label: "Exam Alerts",
  page: "listings",
  description: "The top of Exam Alerts (/exam-info) and its empty list.",
  fields: {
    title: { type: "text", label: "Headline", default: "Exam Alerts", maxLength: 60 },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      default: "Upcoming exam dates, registrations, admit cards and results - all in one place.",
      maxLength: 300,
    },
    browseLabel: {
      type: "text",
      label: "Main button",
      default: "Browse all exams",
      maxLength: 40,
    },
    alertsLabel: { type: "text", label: "Second button", default: "See all alerts", maxLength: 40 },
    upcomingTitle: { type: "text", label: "List heading", default: "Upcoming", maxLength: 40 },
    emptyText: {
      type: "text",
      label: "No alerts",
      default: "No upcoming exam alerts right now.",
      maxLength: 160,
    },
  },
});

export const LISTING_SECTIONS = [
  listingsExams,
  listingsCurrentAffairs,
  listingsStudyMaterial,
  listingsTypingTest,
  listingsExamInfo,
];
