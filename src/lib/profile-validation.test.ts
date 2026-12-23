import { describe, expect, it } from "vitest";
import { cleanProfile, validateProfile } from "./profile-validation";

const valid = { name: "Asha Rao", email: "asha@example.com" };

describe("validateProfile", () => {
  it("accepts a minimal profile and empty optional fields", () => {
    expect(validateProfile(valid)).toEqual({});
    expect(
      validateProfile({ ...valid, mobile: "", username: "", address: "", city: "", country: "" }),
    ).toEqual({});
  });

  it("accepts well-formed optional fields", () => {
    expect(
      validateProfile({
        ...valid,
        mobile: "+91 98765-43210",
        username: "Asha.R_1",
        city: "São Paulo",
        country: "Côte d'Ivoire",
      }),
    ).toEqual({});
  });

  it("requires name and email", () => {
    const e = validateProfile({ name: "  ", email: "" });
    expect(e.name).toMatch(/full name/);
    expect(e.email).toMatch(/email/);
  });

  it.each([
    ["name", "a".repeat(101), /100/],
    ["email", "asha@example", /valid email/],
    ["mobile", "12345", /10-digit/],
    ["username", "ab", /3–30/],
    ["username", "has space", /3–30/],
    ["address", "x".repeat(201), /200/],
    ["city", "Delhi1", /City/],
    ["country", "x".repeat(61), /60/],
  ] as const)("flags an invalid %s", (field, value, message) => {
    expect(validateProfile({ ...valid, [field]: value })[field]).toMatch(message);
  });
});

describe("cleanProfile", () => {
  it("trims values and normalises the mobile number", () => {
    expect(cleanProfile({ name: " Asha ", email: " a@b.co ", mobile: "098765 43210" })).toEqual({
      name: "Asha",
      email: "a@b.co",
      mobile: "9876543210",
      username: "",
      address: "",
      city: "",
      country: "",
    });
  });
});
