// Client-side checks for the Contact Us form. They mirror the backend's
// rules in controllers/contactController.js so most mistakes are caught
// before a request is sent; the backend still validates everything.

// Subject dropdown topics. Must match CONTACT_SUBJECTS in the backend's
// models/ContactMessage.js, which rejects anything else.
export const CONTACT_SUBJECTS = [
  "Account & Login Issues",
  "Mock Test Issues",
  "Incorrect Questions",
  "Typing Test Issues",
  "Study Material",
  "General Enquiry",
  "Feedback & Suggestions",
] as const;
export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

export type ContactForm = {
  name: string;
  email: string;
  phone: string;
  /** "" when the sender doesn't pick one: the field is optional. */
  subject?: string;
  message: string;
  website: string;
};
export type ContactErrors = Partial<
  Record<"name" | "email" | "phone" | "subject" | "message", string>
>;

export const CONTACT_MESSAGE_MAX = 5000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9\s()-]{7,20}$/;

export function validateContact(f: ContactForm): ContactErrors {
  const e: ContactErrors = {};
  const name = f.name.trim();
  const email = f.email.trim();
  const phone = f.phone.trim();
  const message = f.message.trim();
  if (!name) e.name = "Please enter your name";
  else if (name.length > 100) e.name = "Name must be at most 100 characters";
  if (!email) e.email = "Please enter your email";
  else if (!EMAIL_RE.test(email)) e.email = "Please enter a valid email";
  if (phone && !PHONE_RE.test(phone)) e.phone = "Please enter a valid phone number";
  if (f.subject && !(CONTACT_SUBJECTS as readonly string[]).includes(f.subject))
    e.subject = "Please choose a subject from the list";
  if (!message) e.message = "Please enter a message";
  else if (message.length > CONTACT_MESSAGE_MAX)
    e.message = `Message must be at most ${CONTACT_MESSAGE_MAX} characters`;
  return e;
}
