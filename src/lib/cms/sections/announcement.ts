// CMS section for the site-wide announcement bar (new; off by default).
import { defineSection } from "../types";

export const announcementBar = defineSection({
  key: "announcement",
  label: "Announcement bar",
  page: "announcement",
  description:
    "A thin bar above the menu on every page. Visitors can close it; changing the text shows it to them again.",
  fields: {
    enabled: { type: "bool", label: "Show the bar", default: false },
    text: { type: "text", label: "Text", default: "", maxLength: 200 },
    linkLabel: {
      type: "text",
      label: "Link text",
      help: "Shown after the text when a link is set.",
      default: "Learn more",
      maxLength: 40,
    },
    linkHref: {
      type: "url",
      label: "Link",
      help: 'A page on this site ("/exams") or a full link (https://…).',
      default: "",
    },
    tone: {
      type: "select",
      label: "Colour",
      options: [
        { value: "info", label: "Purple (news)" },
        { value: "warning", label: "Amber (warning)" },
        { value: "success", label: "Green (good news)" },
      ],
      default: "info",
    },
    startsAt: {
      type: "date",
      label: "Show from",
      help: "Optional, India time. Leave empty to show it straight away.",
      default: "",
    },
    endsAt: {
      type: "date",
      label: "Show until (including this day)",
      help: "Optional, India time. Leave empty to keep it up.",
      default: "",
    },
  },
});

export const ANNOUNCEMENT_SECTIONS = [announcementBar];
