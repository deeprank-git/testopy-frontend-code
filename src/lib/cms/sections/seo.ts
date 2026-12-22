// CMS sections for each page's search title and description (CMS → SEO).
// There is no seo.home: the home page and the site-wide defaults stay on the
// SEO screen (admin-dashboard.seo.tsx), so each page has one place to edit.
// Defaults are each route's built-in head() texts; the route passes only
// saved values to seoMeta (lib/cms/seo.ts), so its share-preview texts stay
// as they are until an admin sets a title or description here.
import { defineSection } from "../types";

const seoFields = (title: string, description: string) => ({
  title: {
    type: "text" as const,
    label: "Title",
    help: "Shown in search results and link previews. About 60 characters fit.",
    default: title,
    maxLength: 200,
  },
  description: {
    type: "longText" as const,
    label: "Description",
    help: "The line under the title in search results. About 160 characters fit.",
    default: description,
    maxLength: 500,
  },
});

/** Each SEO section's page address, for the preview. */
export const SEO_PATHS: Record<string, string> = {
  "seo.about": "/about-us",
  "seo.contact": "/contact-us",
  "seo.exams": "/exams",
  "seo.currentAffairs": "/current-affairs",
  "seo.studyMaterial": "/study-material",
  "seo.typingTest": "/typing-test",
  "seo.examInfo": "/exam-info",
};

export const seoAbout = defineSection({
  key: "seo.about",
  label: "About Us",
  page: "seo",
  description: "Search title and description of /about-us.",
  fields: seoFields(
    "About Us - Testopy",
    "Testopy brings everything government exam aspirants need into one place: mock tests, previous year papers, current affairs, study material, typing practice and exam alerts.",
  ),
});

export const seoContact = defineSection({
  key: "seo.contact",
  label: "Contact Us",
  page: "seo",
  description: "Search title and description of /contact-us.",
  fields: seoFields(
    "Contact Us - Testopy",
    "Questions about Testopy? Send us a message and our team will get back to you.",
  ),
});

export const seoExams = defineSection({
  key: "seo.exams",
  label: "Exams",
  page: "seo",
  description: "Search title and description of /exams.",
  fields: seoFields(
    "All Government Exams - Testopy",
    "Browse government exams across SSC, Banking, Railways, UPSC and more - free mock tests, previous year papers and exam details.",
  ),
});

export const seoCurrentAffairs = defineSection({
  key: "seo.currentAffairs",
  label: "Current Affairs",
  page: "seo",
  description: "Search title and description of /current-affairs.",
  fields: seoFields(
    "Current Affairs - SSC, Banking, UPSC | Testopy",
    "Stay updated with the latest current affairs for SSC, Banking, Railways, UPSC, State PSC, Defence and other government exams.",
  ),
});

export const seoStudyMaterial = defineSection({
  key: "seo.studyMaterial",
  label: "Study Material",
  page: "seo",
  description: "Search title and description of /study-material.",
  fields: seoFields(
    "Free Study Material - Previous Papers, Mock Tests & Notes | Testopy",
    "Download free study material for SSC, Banking, Railway, WBPSC, Police and other government exams: previous year papers, mock tests, GK and current affairs in English, Hindi and Bengali.",
  ),
});

export const seoTypingTest = defineSection({
  key: "seo.typingTest",
  label: "Typing Test",
  page: "seo",
  description: "Search title and description of /typing-test.",
  fields: seoFields(
    "Typing Test - English, Hindi (Remington / Inscript) & Bengali | Testopy",
    "Free online typing tests for SSC, court, police and WB exams: English, Hindi Remington GAIL and Inscript, and Bengali Inscript, with exam-style scoring and leaderboards.",
  ),
});

export const seoExamInfo = defineSection({
  key: "seo.examInfo",
  label: "Exam Alerts",
  page: "seo",
  description: "Search title and description of /exam-info.",
  fields: seoFields(
    "Exam Alerts - Exam Dates, Registrations, Admit Cards & Results | Testopy",
    "Upcoming government exam dates, registrations, admit cards and results in one place.",
  ),
});

export const SEO_SECTIONS = [
  seoAbout,
  seoContact,
  seoExams,
  seoCurrentAffairs,
  seoStudyMaterial,
  seoTypingTest,
  seoExamInfo,
];
