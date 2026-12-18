import { describe, expect, it } from "vitest";
import { validateContact } from "./contact";

const ok = { name: "Asha", email: "asha@example.com", phone: "", message: "Hi", website: "" };

describe("validateContact", () => {
  it("accepts a complete form without a phone", () => {
    expect(validateContact(ok)).toEqual({});
  });

  it("accepts a valid phone", () => {
    expect(validateContact({ ...ok, phone: "+91 98765-43210" })).toEqual({});
  });

  it("requires name, email and message", () => {
    expect(
      Object.keys(validateContact({ ...ok, name: " ", email: "", message: "" })).sort(),
    ).toEqual(["email", "message", "name"]);
  });

  it("rejects a malformed email and phone", () => {
    const e = validateContact({ ...ok, email: "asha@", phone: "abc" });
    expect(e.email).toMatch(/valid email/);
    expect(e.phone).toMatch(/valid phone/);
  });

  it("accepts a listed subject and rejects anything else", () => {
    expect(validateContact({ ...ok, subject: "Mock Test Issues" })).toEqual({});
    expect(validateContact({ ...ok, subject: "Refunds" }).subject).toMatch(/subject/);
  });

  it("checks the subject against the admin's list when one is given (CMS → Contact)", () => {
    const list = ["Refunds", "Other"];
    expect(validateContact({ ...ok, subject: "Refunds" }, list)).toEqual({});
    expect(validateContact({ ...ok, subject: "Mock Test Issues" }, list).subject).toMatch(
      /subject/,
    );
  });

  it("rejects an over-long message", () => {
    expect(validateContact({ ...ok, message: "x".repeat(5001) }).message).toMatch(/at most/);
  });
});
