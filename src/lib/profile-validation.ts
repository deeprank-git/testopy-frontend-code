// Client-side checks for the profile form (student and admin Profile pages).
// They mirror the backend's utils/profileFields.js, which still validates
// everything on PUT /users/me.

import { normalizeMobile } from "@/lib/mobile";
import { cn } from "@/lib/utils";

export type ProfileForm = {
  name?: string;
  email?: string;
  mobile?: string;
  username?: string;
  address?: string;
  city?: string;
  country?: string;
};
export type ProfileField = keyof ProfileForm;
export type ProfileErrors = Partial<Record<ProfileField, string>>;

export const PROFILE_LIMITS = { name: 100, email: 254, address: 200, city: 60, country: 60 };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9_.]{3,30}$/;
const PLACE_RE = /^[\p{L}\p{M}\s.'-]+$/u;

export function validateProfile(f: ProfileForm): ProfileErrors {
  const e: ProfileErrors = {};
  const v = (k: ProfileField) => (f[k] ?? "").trim();

  const name = v("name");
  if (!name) e.name = "Please enter your full name";
  else if (name.length > PROFILE_LIMITS.name) e.name = "Name must be at most 100 characters";

  const email = v("email");
  if (!email) e.email = "Please enter your email address";
  else if (email.length > PROFILE_LIMITS.email || !EMAIL_RE.test(email))
    e.email = "Please enter a valid email address";

  const mobile = v("mobile");
  if (mobile && !normalizeMobile(mobile)) e.mobile = "Please enter a valid 10-digit mobile number";

  const username = v("username").toLowerCase();
  if (username && !USERNAME_RE.test(username))
    e.username = "3–30 characters: letters, numbers, dots or underscores";

  if (v("address").length > PROFILE_LIMITS.address)
    e.address = "Address must be at most 200 characters";

  for (const [k, label] of [
    ["city", "City"],
    ["country", "Country"],
  ] as const) {
    const value = v(k);
    if (value.length > PROFILE_LIMITS[k]) e[k] = `${label} must be at most 60 characters`;
    else if (value && !PLACE_RE.test(value)) e[k] = `${label} can only contain letters`;
  }

  return e;
}

/** The values to send: trimmed, mobile as its bare 10 digits. */
export function cleanProfile(f: ProfileForm): Required<ProfileForm> {
  const v = (k: ProfileField) => (f[k] ?? "").trim();
  const mobile = v("mobile");
  return {
    name: v("name"),
    email: v("email"),
    mobile: mobile ? (normalizeMobile(mobile) ?? mobile) : "",
    username: v("username"),
    address: v("address"),
    city: v("city"),
    country: v("country"),
  };
}

/**
 * Props that mark an input invalid and link it to its FieldError.
 * `className` is the input's own classes, kept either way.
 */
export function invalidProps(id: string, message?: string, className?: string) {
  return message
    ? {
        "aria-invalid": true,
        "aria-describedby": id,
        className: cn(className, "border-destructive focus-visible:border-destructive"),
      }
    : { className };
}
