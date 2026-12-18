// The built-in Terms & Conditions text (shown by TermsAndConditions.tsx; turned into editor
// HTML by lib/legal-html.tsx for the Pages admin).
import type { EmailSlot, LegalDoc } from "./LegalDocument";

const sections = (email: EmailSlot) => [
  {
    title: "Acceptance of Terms",
    content: (
      <p>
        By accessing or using Testopy ("the Platform"), you confirm that you have read, understood,
        and agree to be bound by these Terms and Conditions and our Privacy Policy. If you do not
        agree, please discontinue use of the Platform immediately. These Terms apply to all users
        including students, visitors, and administrators.
      </p>
    ),
  },
  {
    title: "Eligibility",
    content: (
      <>
        <p className="mb-3">To use Testopy, you must:</p>
        <ul className="space-y-2">
          <li>Be at least 18 years of age.</li>
          <li>Provide accurate and complete registration information.</li>
          <li>Not have been previously suspended or removed from the Platform.</li>
        </ul>
        <p className="mt-3">
          By creating an account, you represent that you meet these eligibility requirements.
        </p>
      </>
    ),
  },
  {
    title: "Account Responsibilities",
    content: (
      <>
        <p className="mb-3">When you create an account on Testopy, you are responsible for:</p>
        <ul className="space-y-2">
          <li>Maintaining the confidentiality of your login credentials.</li>
          <li>All activity that occurs under your account.</li>
          <li>Notifying us immediately at {email()} if you suspect unauthorised access.</li>
          <li>Keeping your profile information accurate and up to date.</li>
        </ul>
        <p className="mt-3">
          Testopy is not liable for any loss or damage arising from your failure to protect your
          account credentials.
        </p>
      </>
    ),
  },
  {
    title: "Use of the Platform",
    content: (
      <>
        <p className="mb-3">You agree to use Testopy only for lawful purposes. You must not:</p>
        <ul className="space-y-2">
          <li>
            Copy, reproduce, or distribute any content from the Platform without prior written
            permission.
          </li>
          <li>Use automated scripts, bots, or scrapers to access the Platform.</li>
          <li>
            Attempt to gain unauthorised access to any part of the Platform or its infrastructure.
          </li>
          <li>
            Upload, post, or share content that is unlawful, offensive, defamatory, or infringes any
            third-party rights.
          </li>
          <li>
            Impersonate any person or entity, or misrepresent your affiliation with any person or
            entity.
          </li>
          <li>Interfere with or disrupt the integrity or performance of the Platform.</li>
        </ul>
      </>
    ),
  },
  {
    title: "Intellectual Property",
    content: (
      <>
        <p className="mb-3">
          All content on Testopy - including but not limited to mock test questions, previous year
          paper compilations, current affairs articles, explanations, graphics, and software - is
          owned by or licensed to Testopy and is protected by applicable intellectual property laws.
        </p>
        <p>
          You are granted a limited, non-exclusive, non-transferable licence to access and use the
          Platform for personal, non-commercial educational purposes only. This licence does not
          permit redistribution, resale, or creation of derivative works based on our content.
        </p>
      </>
    ),
  },
  {
    title: "Subscriptions and Payments",
    content: (
      <>
        <ul className="space-y-2">
          <li>Certain features of Testopy may require a paid subscription.</li>
          <li>
            All fees are stated in Indian Rupees (INR) and are inclusive of applicable taxes unless
            stated otherwise.
          </li>
          <li>
            Payments are processed securely by our third-party payment partner. We do not store your
            card details.
          </li>
          <li>Subscriptions automatically renew unless cancelled before the renewal date.</li>
          <li>Refunds are subject to our refund policy communicated at the time of purchase.</li>
        </ul>
      </>
    ),
  },
  {
    title: "Disclaimer of Warranties",
    content: (
      <>
        <p className="mb-3">
          Testopy is provided on an "as is" and "as available" basis without warranties of any kind,
          either express or implied. We do not warrant that:
        </p>
        <ul className="space-y-2">
          <li>
            The Platform will be uninterrupted, error-free, or free of viruses or other harmful
            components.
          </li>
          <li>The content is complete, accurate, or up to date at all times.</li>
          <li>Use of the Platform will guarantee success in any examination.</li>
        </ul>
      </>
    ),
  },
  {
    title: "Limitation of Liability",
    content: (
      <p>
        To the fullest extent permitted by law, Testopy and its directors, employees, and affiliates
        shall not be liable for any indirect, incidental, special, consequential, or punitive
        damages - including loss of data, revenue, or exam performance - arising out of or in
        connection with your use of the Platform, even if we have been advised of the possibility of
        such damages. Our total liability for any claim shall not exceed the amount you paid to us
        in the 12 months preceding the claim.
      </p>
    ),
  },
  {
    title: "Third-Party Links and Services",
    content: (
      <p>
        The Platform may contain links to third-party websites, exam bodies, or government portals.
        These links are provided for convenience only. Testopy does not endorse, control, or assume
        responsibility for the content or practices of any third-party sites. Your interactions with
        third-party services are governed by their respective terms and privacy policies.
      </p>
    ),
  },
  {
    title: "Termination",
    content: (
      <>
        <p className="mb-3">
          We reserve the right to suspend or terminate your account at any time, with or without
          notice, if we believe you have violated these Terms or engaged in conduct that is harmful
          to other users, the Platform, or third parties.
        </p>
        <p>
          You may delete your account at any time by contacting us at {email()}. Upon termination,
          your right to use the Platform ceases immediately.
        </p>
      </>
    ),
  },
  {
    title: "Governing Law",
    content: (
      <p>
        These Terms are governed by and construed in accordance with the laws of India. Any disputes
        arising out of or in connection with these Terms shall be subject to the exclusive
        jurisdiction of the courts located in India.
      </p>
    ),
  },
  {
    title: "Changes to These Terms",
    content: (
      <p>
        We may revise these Terms and Conditions from time to time. When we do, we will update the
        "Last updated" date at the top of this page and, for material changes, notify you via email
        or a prominent notice on the Platform. Your continued use of Testopy after any changes take
        effect constitutes your acceptance of the revised Terms.
      </p>
    ),
  },
];

/** The page's text (the site and the admin's "Start from current text" both use it). */
export const termsDoc = (email: EmailSlot): LegalDoc => ({
  title: "Terms & Conditions",
  updated: "Last updated: August 1, 2026",
  intro:
    "Please read these Terms and Conditions carefully before using Testopy. They govern your access to and use of our platform and constitute a legally binding agreement between you and Testopy.",
  sections: sections(email),
  contactTitle: "13. Contact Us",
  contactText: "If you have any questions about these Terms and Conditions, please contact us:",
});
