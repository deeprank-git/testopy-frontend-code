import { LegalDocument, type EmailSlot } from "./LegalDocument";
import { privacyPolicyDoc } from "./privacy-policy-doc";
import { SupportEmail } from "./SupportEmail";

const siteSupportEmail: EmailSlot = (className) => <SupportEmail className={className} />;

/** `supportEmail`: how to show the contact address (default: SupportEmail, from Settings). */
export function PrivacyPolicy({ supportEmail = siteSupportEmail }: { supportEmail?: EmailSlot }) {
  return <LegalDocument doc={privacyPolicyDoc(supportEmail)} email={supportEmail} />;
}
