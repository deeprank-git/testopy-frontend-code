import { describe, expect, it } from "vitest";
import { emailSectionDefs } from "./email-sections";

const API = {
  "email.signupOtp": {
    label: "Sign-up verification code",
    description: "Sent on sign-up.",
    placeholders: ["minutes"],
    fields: {
      subject: { label: "Subject", default: "Your code" },
      expiry: { label: "Expiry line", help: "Shown in bold.", default: "In {{minutes}} minutes." },
    },
  },
};

describe("emailSectionDefs", () => {
  it("turns the backend's email list into CMS sections on the Emails tab", () => {
    const [def] = emailSectionDefs(API);
    expect(def).toMatchObject({
      key: "email.signupOtp",
      label: "Sign-up verification code",
      description: "Sent on sign-up.",
      page: "emails",
      placeholders: ["minutes"],
    });
  });

  it("makes the subject one line and every other slot multi-line text", () => {
    const [def] = emailSectionDefs(API);
    expect(def.fields.subject).toEqual({ type: "text", label: "Subject", default: "Your code" });
    expect(def.fields.expiry).toEqual({
      type: "longText",
      label: "Expiry line",
      help: "Shown in bold.",
      default: "In {{minutes}} minutes.",
    });
  });

  it("ignores keys that aren't emails, and missing data", () => {
    expect(emailSectionDefs({ "home.hero": API["email.signupOtp"] })).toEqual([]);
    expect(emailSectionDefs(undefined)).toEqual([]);
  });
});
