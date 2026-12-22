// The layout shared by the built-in legal pages (PrivacyPolicy,
// TermsAndConditions), and the type their text comes in. The admin's "Start
// from current text" (lib/legal-html.tsx) turns the same text into editor
// HTML, so each page's text lives in one place.
import type { ReactNode } from "react";

/** Renders the contact address. The site passes SupportEmail (needs React Query and the router). */
export type EmailSlot = (className?: string) => ReactNode;

export type LegalDoc = {
  title: string;
  updated: string;
  intro: string;
  sections: { title: string; content: ReactNode }[];
  contactTitle: string;
  contactText: string;
};

export function LegalDocument({ doc, email }: { doc: LegalDoc; email: EmailSlot }) {
  return (
    <div className="space-y-0">
      {/* Header */}
      <div className="pb-6 border-b border-border">
        <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full mb-3">
          Legal Document
        </div>
        <h1 className="text-2xl md:text-3xl font-display font-extrabold text-foreground">
          {doc.title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{doc.updated}</p>
        <p className="mt-4 text-[15px] leading-7 text-muted-foreground">{doc.intro}</p>
      </div>

      {/* Sections */}
      <div className="divide-y divide-border">
        {doc.sections.map((section, i) => (
          <div key={i} className="py-6 flex gap-4 sm:gap-6">
            <div className="shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
              {i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-semibold text-foreground mb-3">{section.title}</h2>
              <div className="text-[14.5px] leading-7 text-muted-foreground [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2">
                {section.content}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Contact callout */}
      <div className="mt-2 rounded-xl bg-muted/60 border border-border p-5">
        <h2 className="text-base font-semibold text-foreground mb-1">{doc.contactTitle}</h2>
        <p className="text-[14.5px] text-muted-foreground mb-3">{doc.contactText}</p>
        <div className="flex flex-col sm:flex-row gap-3">
          {email("inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline")}
          <span className="hidden sm:inline text-muted-foreground">·</span>
        </div>
      </div>
    </div>
  );
}
