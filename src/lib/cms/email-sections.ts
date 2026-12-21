// Email sections (CMS → Emails). The backend owns their text slots, defaults
// and placeholders (config/emailContent.js, GET /api/admin/content/emails);
// this turns that list into CMS section definitions for the list and editor.
import type { Field, SectionDef } from "./types";

export type ApiEmailSection = {
  label: string;
  description?: string;
  placeholders: string[];
  fields: Record<string, { label: string; help?: string; default: string }>;
};

export type EmailSectionDef = SectionDef & { placeholders: string[] };

export const isEmailSection = (def: SectionDef): def is EmailSectionDef => "placeholders" in def;

export function emailSectionDefs(
  api: Record<string, ApiEmailSection> | undefined,
): EmailSectionDef[] {
  return Object.entries(api ?? {})
    .filter(([key]) => key.startsWith("email."))
    .map(([key, s]) => ({
      key,
      label: s.label,
      ...(s.description ? { description: s.description } : {}),
      page: "emails" as const,
      placeholders: s.placeholders,
      fields: Object.fromEntries(
        Object.entries(s.fields).map(([name, f]): [string, Field] => [
          name,
          {
            type: name === "subject" ? "text" : "longText",
            label: f.label,
            ...(f.help ? { help: f.help } : {}),
            default: f.default,
          },
        ]),
      ),
    }));
}
