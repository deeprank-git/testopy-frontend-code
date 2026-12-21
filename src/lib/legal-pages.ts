// The legal pages built in to the app (components/site/PrivacyPolicy.tsx,
// TermsAndConditions.tsx). /pages/<slug> shows the built-in text while the
// CMS page is missing, a draft, empty, or an older record (lib/page-content.ts).
export const BUILT_IN_LEGAL: { slug: string; title: string }[] = [
  { slug: "privacy-policy", title: "Privacy Policy" },
  { slug: "terms-and-conditions", title: "Terms & Conditions" },
];
