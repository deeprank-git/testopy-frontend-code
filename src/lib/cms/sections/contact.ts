// CMS sections for Contact Us (src/routes/contact-us.tsx,
// components/site/contact/). Every default is today's built-in text.
// Validation and error messages stay in code (lib/contact.ts).
import { defineSection } from "../types";
import { CONTACT_SUBJECTS } from "@/lib/contact";

/** The Contact Us FAQs; also the starting questions of the home-page FAQ block. */
export const CONTACT_FAQ_DEFAULTS = [
  {
    question: "How can I report an incorrect mock test question?",
    answerHtml:
      '<p>While taking a test, select <b>Report Issue</b> above the question. After you submit, you can also use <b>Report Question</b> on any question in your result\'s solutions. Our team reviews every report. For anything else, send us a message with the subject "Incorrect Questions".</p>',
  },
  {
    question: "I cannot log in to my account. What should I do?",
    answerHtml:
      '<p>On the <a href="/auth?mode=login">login page</a>, choose <b>Forgot Password?</b> and we\'ll email you a code to set a new password. Check your spam folder if it doesn\'t arrive. Still stuck? Send us a message from the email address you registered with, choosing "Account &amp; Login Issues".</p>',
  },
  {
    question: "Where can I find previous year question papers?",
    answerHtml:
      '<p>Open <a href="/exams">Exams</a>, choose your exam and switch to the <b>Previous Year Papers</b> tab. Each paper can be attempted like a timed mock test. Downloadable papers and notes are in <a href="/study-material">Study Material</a>.</p>',
  },
  {
    question: "How can I get help with a technical issue?",
    answerHtml:
      "<p>First, refresh the page and make sure you're using an up-to-date browser. If a test was interrupted, your progress is saved and you can resume it from the exam page. If the problem continues, send us a message with your device, browser and the test name, and we'll look into it.</p>",
  },
];

export const contactHero = defineSection({
  key: "contact.hero",
  label: "Hero",
  page: "contact",
  description: "The heading at the top of Contact Us.",
  fields: {
    eyebrow: {
      type: "text",
      label: "Small line above",
      default: "We're here to help",
      maxLength: 60,
    },
    titleBefore: {
      type: "text",
      label: "Headline: start",
      default: "Let's make your",
      maxLength: 80,
    },
    titleHighlight: {
      type: "text",
      label: "Headline: highlighted words",
      default: "preparation easier.",
      maxLength: 60,
    },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      default:
        "Have a question, suggestion or need assistance? Tell us what you need. Our team is always happy to help.",
      maxLength: 300,
    },
  },
});

export const contactCards = defineSection({
  key: "contact.cards",
  label: "Info cards",
  page: "contact",
  description: "The three cards beside the form.",
  fields: {
    cards: {
      type: "list",
      label: "Cards",
      itemLabel: "Card",
      help: "The Email Support card always shows the contact email from Settings as its bold line.",
      fixed: true, // paired with CARD_ICONS[slot] in ContactCards.tsx
      itemFields: {
        title: { type: "text", label: "Title", default: "", maxLength: 40 },
        value: { type: "text", label: "Bold line", default: "", maxLength: 60 },
        text: { type: "text", label: "Text", default: "", maxLength: 160 },
      },
      default: [
        { title: "Email Support", value: "", text: "Get help with your account and preparation." },
        {
          title: "Response Time",
          value: "1–2 working days",
          text: "We aim to respond to every message promptly.",
        },
        {
          title: "Student Support",
          value: "We're here to help.",
          text: "Questions about mock tests, incorrect questions or technical issues.",
        },
      ],
    },
  },
});

const label = (l: string, value: string) =>
  ({ type: "text", label: l, default: value, maxLength: 60 }) as const;

export const contactForm = defineSection({
  key: "contact.form",
  label: "Message form",
  page: "contact",
  description: "Labels, placeholders, the subject list and the thank-you message of the form.",
  fields: {
    heading: label("Heading", "Send us a message"),
    intro: {
      type: "text",
      label: "Intro",
      default: "Fill in the details and we'll get back to you.",
      maxLength: 160,
    },
    nameLabel: label("Name: label", "Full Name"),
    namePlaceholder: label("Name: placeholder", "Your full name"),
    emailLabel: label("Email: label", "Email Address"),
    emailPlaceholder: label("Email: placeholder", "you@example.com"),
    phoneLabel: label("Phone: label", "Phone Number"),
    phoneHint: label("Phone: hint", "Optional"),
    phonePlaceholder: label("Phone: placeholder", "+91 98765 43210"),
    subjectLabel: label("Subject: label", "Subject"),
    subjectPlaceholder: label("Subject: placeholder", "Choose a topic"),
    subjects: {
      type: "list",
      label: "Subject choices",
      itemLabel: "Subject",
      help: "The topics a visitor can pick. Messages in the admin inbox show the chosen text.",
      maxItems: 20,
      itemFields: { label: { type: "text", label: "Subject", default: "", maxLength: 80 } },
      default: CONTACT_SUBJECTS.map((s) => ({ label: s })),
    },
    messageLabel: label("Message: label", "Message"),
    messagePlaceholder: {
      type: "text",
      label: "Message: placeholder",
      default: "Tell us how we can help. For a test or question, include its name.",
      maxLength: 160,
    },
    submit: label("Send button", "Send Message"),
    sending: label("Send button while sending", "Sending…"),
    requiredBefore: label('Required note: before the "*"', "Fields marked"),
    requiredAfter: label('Required note: after the "*"', "are required."),
    successTitle: {
      type: "text",
      label: "Thank-you: title",
      help: 'The sender\'s first name is added after it, as in "Message sent, Asha."',
      default: "Message sent",
      maxLength: 60,
    },
    successText: {
      type: "text",
      label: "Thank-you: text",
      help: "{email} is replaced by the sender's email address.",
      default: "Thanks for reaching out. We'll reply to {email} within 1–2 working days.",
      maxLength: 200,
    },
    sendAnother: label("Thank-you: button", "Send another message"),
  },
});

export const contactFaqs = defineSection({
  key: "contact.faqs",
  label: "FAQs",
  page: "contact",
  description: "The questions and answers at the bottom of Contact Us.",
  fields: {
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

export const CONTACT_SECTIONS = [contactHero, contactCards, contactForm, contactFaqs];
