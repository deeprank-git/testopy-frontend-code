import { LegalDocument, type EmailSlot } from "./LegalDocument";
import { termsDoc } from "./terms-doc";
import { SupportEmail } from "./SupportEmail";

const siteSupportEmail: EmailSlot = (className) => <SupportEmail className={className} />;

/** `supportEmail`: how to show the contact address (default: SupportEmail, from Settings). */
export function TermsAndConditions({
  supportEmail = siteSupportEmail,
}: {
  supportEmail?: EmailSlot;
}) {
  return <LegalDocument doc={termsDoc(supportEmail)} email={supportEmail} />;
}
