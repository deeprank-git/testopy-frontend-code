// Preview helpers for the login / sign-up page (see previews.tsx). They
// render the page's real pieces; the forms' inputs are left out.
import type { ReactNode } from "react";
import {
  AuthCommunity,
  AuthVisual,
  FormHeading,
  SubmitButton,
  SwitchMode,
} from "@/components/site/auth/AuthParts";
import { OtpHeading } from "@/components/site/auth/EmailOtpStep";
import type { authForms, authPanel } from "@/lib/cms/sections/auth";
import { fillToken } from "@/lib/cms/template";
import type { SectionContent } from "@/lib/cms/types";

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="eyebrow mb-2 text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[420px] rounded-3xl border border-[#e9e7f2] bg-white p-6">
      {children}
    </div>
  );
}

/** The side panel, then the line under the form both ways (many / few students). */
export function AuthPanelPreview({ content: c }: { content: SectionContent<typeof authPanel> }) {
  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-[640px]">
        <AuthVisual content={c} />
      </div>
      <Labelled label="Under the form (1,000+ students)">
        <AuthCommunity content={c} students={12500} />
      </Labelled>
      <Labelled label="Under the form (fewer students)">
        <AuthCommunity content={c} />
      </Labelled>
    </div>
  );
}

function DialogText({ title, text }: { title: string; text: string }) {
  return (
    <div className="mx-auto max-w-lg rounded-lg border border-border bg-background p-6">
      <h2 className="text-lg font-semibold leading-none tracking-tight">{title}</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

export function AuthFormsPreview({ content: t }: { content: SectionContent<typeof authForms> }) {
  return (
    <div className="space-y-8">
      <Labelled label="Log in">
        <Panel>
          <FormHeading title={t.loginTitle} subtitle={t.loginSubtitle} />
          <div className="mt-6 text-right text-[13px] font-medium text-primary">{t.forgotLink}</div>
          <div className="mt-3">
            <SubmitButton busy={false} busyLabel="">
              {t.loginButton}
            </SubmitButton>
          </div>
          <SwitchMode to="signup" prompt={t.toSignupPrompt} label={t.toSignupLink} />
        </Panel>
      </Labelled>

      <Labelled label="Sign up">
        <Panel>
          <FormHeading title={t.signupTitle} subtitle={t.signupSubtitle} />
          <div className="mt-6">
            <SubmitButton busy={false} busyLabel="">
              {t.signupButton}
            </SubmitButton>
          </div>
          <SwitchMode to="login" prompt={t.toLoginPrompt} label={t.toLoginLink} />
        </Panel>
      </Labelled>

      <Labelled label="Verify email (after sign up)">
        <Panel>
          <OtpHeading content={t} maskedEmail="ra****@gmail.com" />
          <div className="mt-6">
            <SubmitButton busy={false} busyLabel="">
              {t.otpButton}
            </SubmitButton>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#727b91]">
            <span className="font-medium">← {t.otpChangeEmail}</span>
            <span>
              {t.otpResendPrompt}{" "}
              <span className="font-semibold text-primary">{t.otpResendLabel}</span>
            </span>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#9aa1b5]">{t.otpSpamTip}</p>
        </Panel>
      </Labelled>

      <Labelled label="Forgot password: the three steps">
        <div className="space-y-3">
          <DialogText title={t.resetTitle} text={t.resetText} />
          <DialogText
            title={t.resetCodeTitle}
            text={fillToken(t.resetCodeText, "email", "you@example.com")}
          />
          <DialogText title={t.resetDoneTitle} text={t.resetDoneText} />
        </div>
      </Labelled>
    </div>
  );
}
