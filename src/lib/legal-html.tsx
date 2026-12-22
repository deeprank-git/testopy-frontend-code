// The built-in Privacy Policy / Terms as editor HTML, for "Start from current
// text" in the Pages admin. Rendered with a plain mailto stand-in for
// SupportEmail, so it needs no React Query or router (see legal-html.test.ts).
// The page title is left out: a CMS page shows its own title above the text.
import { renderToStaticMarkup } from "react-dom/server";
import type { EmailSlot, LegalDoc } from "@/components/site/LegalDocument";
import { privacyPolicyDoc } from "@/components/site/privacy-policy-doc";
import { termsDoc } from "@/components/site/terms-doc";

const DOCS: Record<string, (email: EmailSlot) => LegalDoc> = {
  "privacy-policy": privacyPolicyDoc,
  "terms-and-conditions": termsDoc,
};

export function legalPageHtml(slug: string, contactEmail: string): string | null {
  const build = DOCS[slug];
  if (!build) return null;
  const email = contactEmail.trim();
  const standIn: EmailSlot = () =>
    email ? <a href={`mailto:${email}`}>{email}</a> : <a href="/contact-us">our Contact Us page</a>;
  const doc = build(standIn);
  const html = renderToStaticMarkup(
    <>
      <p>
        <em>{doc.updated}</em>
      </p>
      <p>{doc.intro}</p>
      {doc.sections.map((s, i) => (
        <div key={i}>
          <h2>
            {i + 1}. {s.title}
          </h2>
          {s.content}
        </div>
      ))}
      <h2>{doc.contactTitle}</h2>
      <p>{doc.contactText}</p>
      <p>{standIn()}</p>
    </>,
  );
  return (
    html
      // Bold lead-ins ("Account details:") were styled spans.
      .replace(/<span class="font-medium text-foreground">(.*?)<\/span>/g, "<strong>$1</strong>")
      .replace(/ class="[^"]*"/g, "")
      .replace(/<\/?div>/g, "")
      .replace(/<span>(.*?)<\/span>/g, "$1")
  );
}
