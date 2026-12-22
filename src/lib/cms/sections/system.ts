// CMS sections for the system screens: maintenance, page not found, and the
// "page didn't load" error screen. Every default is today's built-in text.
import { defineSection } from "../types";

export const systemMaintenance = defineSection({
  key: "system.maintenance",
  label: "Maintenance screen",
  page: "system",
  description: "Shown to visitors while Maintenance Mode is on (admin Settings).",
  fields: {
    title: { type: "text", label: "Heading", default: "We'll be right back", maxLength: 80 },
    text: {
      type: "longText",
      label: "Text",
      default: "The site is down for maintenance. Please check back soon.",
      maxLength: 300,
    },
    signInLabel: { type: "text", label: "Sign-in link", default: "Admin sign in", maxLength: 40 },
  },
});

export const systemNotFound = defineSection({
  key: "system.notFound",
  label: "Page not found (404)",
  page: "system",
  fields: {
    title: { type: "text", label: "Heading", default: "Page not found", maxLength: 80 },
    text: {
      type: "longText",
      label: "Text",
      default: "The page you're looking for doesn't exist or has been moved.",
      maxLength: 300,
    },
    homeLabel: { type: "text", label: "Button", default: "Go home", maxLength: 40 },
  },
});

export const systemError = defineSection({
  key: "system.error",
  label: "Error screen",
  page: "system",
  description: "Shown when a page fails to load.",
  fields: {
    title: { type: "text", label: "Heading", default: "This page didn't load", maxLength: 80 },
    text: {
      type: "longText",
      label: "Text",
      default: "Something went wrong on our end. You can try refreshing or head back home.",
      maxLength: 300,
    },
    retryLabel: { type: "text", label: "Retry button", default: "Try again", maxLength: 40 },
    homeLabel: { type: "text", label: "Home button", default: "Go home", maxLength: 40 },
  },
});

export const SYSTEM_SECTIONS = [systemMaintenance, systemNotFound, systemError];
