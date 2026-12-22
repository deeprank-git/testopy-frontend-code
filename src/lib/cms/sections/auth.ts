// CMS sections for the login / sign-up page (src/routes/auth.tsx,
// components/site/auth/). Every default is today's built-in text, copied
// exactly. Field labels, validation and error messages stay in code: they're
// tied to the form logic.
import { defineSection } from "../types";

export const authPanel = defineSection({
  key: "auth.panel",
  label: "Side panel",
  page: "auth",
  description: "The illustrated panel beside the form, and the line under the form.",
  fields: {
    eyebrow: { type: "text", label: "Small line above", default: "Testopy", maxLength: 30 },
    titleLine1: {
      type: "text",
      label: "Headline: first line",
      default: "Prepare. Practice.",
      maxLength: 40,
    },
    titleLine2: {
      type: "text",
      label: "Headline: second line (gradient)",
      default: "Succeed.",
      maxLength: 30,
    },
    subtitle: {
      type: "longText",
      label: "Sub-line",
      default: "Everything you need to move closer to your dream career.",
      maxLength: 200,
    },
    features: {
      type: "list",
      label: "Feature bar",
      itemLabel: "Feature",
      fixed: true,
      itemFields: { label: { type: "text", label: "Label", default: "", maxLength: 30 } },
      default: [
        { label: "Mock Tests" },
        { label: "Study Material" },
        { label: "Previous Papers" },
        { label: "Current Affairs" },
      ],
    },
    communityCount: {
      type: "text",
      label: "Under the form: student count (bold)",
      help: "Shown once there are 1,000+ students. {count} is the number.",
      default: "{count}+ aspirants",
      maxLength: 60,
    },
    communityCountAfter: {
      type: "text",
      label: "Under the form: after the count",
      default: "are preparing on Testopy",
      maxLength: 80,
    },
    communityBefore: {
      type: "text",
      label: "Under the form (fewer students): start",
      default: "Join aspirants preparing for",
      maxLength: 80,
    },
    communityHighlight: {
      type: "text",
      label: "Under the form (fewer students): bold words",
      default: "SSC, Banking, Railways",
      maxLength: 60,
    },
    communityAfter: {
      type: "text",
      label: "Under the form (fewer students): end",
      default: "and state exams",
      maxLength: 60,
    },
  },
});

export const authForms = defineSection({
  key: "auth.forms",
  label: "Forms",
  page: "auth",
  description:
    "Headings, buttons and helper lines of log-in, sign-up, email verification and password reset.",
  fields: {
    loginTitle: {
      type: "text",
      label: "Log in: heading",
      default: "Welcome to Testopy",
      maxLength: 60,
    },
    loginSubtitle: {
      type: "longText",
      label: "Log in: sub-line",
      default: "Continue your preparation and stay on track towards your goals.",
      maxLength: 200,
    },
    forgotLink: {
      type: "text",
      label: "Log in: forgot-password link",
      default: "Forgot Password?",
      maxLength: 40,
    },
    loginButton: { type: "text", label: "Log in: button", default: "Log In", maxLength: 40 },
    toSignupPrompt: {
      type: "text",
      label: "Log in: switch line",
      default: "Don't have an account?",
      maxLength: 60,
    },
    toSignupLink: { type: "text", label: "Log in: switch link", default: "Sign Up", maxLength: 30 },

    signupTitle: {
      type: "text",
      label: "Sign up: heading",
      default: "Create Your Testopy Account",
      maxLength: 60,
    },
    signupSubtitle: {
      type: "longText",
      label: "Sign up: sub-line",
      default: "Join fellow aspirants preparing for a better future.",
      maxLength: 200,
    },
    signupButton: {
      type: "text",
      label: "Sign up: button",
      default: "Continue with Email Verification",
      maxLength: 50,
    },
    toLoginPrompt: {
      type: "text",
      label: "Sign up: switch line",
      default: "Already have an account?",
      maxLength: 60,
    },
    toLoginLink: { type: "text", label: "Sign up: switch link", default: "Log In", maxLength: 30 },

    otpTitle: {
      type: "text",
      label: "Verify email: heading",
      default: "Verify Your Email",
      maxLength: 60,
    },
    otpText: {
      type: "longText",
      label: "Verify email: sub-line",
      default: "We've sent a 6-digit verification code to your email address.",
      maxLength: 200,
    },
    otpButton: {
      type: "text",
      label: "Verify email: button",
      default: "Verify Email",
      maxLength: 40,
    },
    otpChangeEmail: {
      type: "text",
      label: "Verify email: back link",
      default: "Change Email",
      maxLength: 40,
    },
    otpResendPrompt: {
      type: "text",
      label: "Verify email: resend line",
      default: "Didn't get it?",
      maxLength: 40,
    },
    otpResendLabel: {
      type: "text",
      label: "Verify email: resend link",
      default: "Resend OTP",
      maxLength: 30,
    },
    otpSpamTip: {
      type: "longText",
      label: "Verify email: tip at the bottom",
      default: "Check your spam or promotions folder if the email isn't in your inbox.",
      maxLength: 200,
    },

    resetTitle: {
      type: "text",
      label: "Reset password: heading",
      default: "Reset your password",
      maxLength: 60,
    },
    resetText: {
      type: "longText",
      label: "Reset password: sub-line",
      default:
        "Enter the email address associated with your account and we'll send you a one-time code to reset your password.",
      maxLength: 250,
    },
    resetCodeTitle: {
      type: "text",
      label: "Reset password, code step: heading",
      default: "Enter the code",
      maxLength: 60,
    },
    resetCodeText: {
      type: "longText",
      label: "Reset password, code step: sub-line",
      help: "{email} is the address the code went to.",
      default: "We sent a 6-digit code to {email}. It expires in 10 minutes.",
      maxLength: 250,
    },
    resetDoneTitle: {
      type: "text",
      label: "Reset password, done: heading",
      default: "Password reset",
      maxLength: 60,
    },
    resetDoneText: {
      type: "longText",
      label: "Reset password, done: line",
      default: "Your password has been updated. You can now log in with your new password.",
      maxLength: 250,
    },
  },
});

export const AUTH_SECTIONS = [authPanel, authForms];
