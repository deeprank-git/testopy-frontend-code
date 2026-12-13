// Illustrated profile avatars (Microsoft Fluent Emoji 3D, MIT — see
// public/images/avatars/CREDITS.md). The backend stores only the id and
// validates it against the same list in utils/avatars.js; the default pick
// uses the same hash there, so a user's default is identical on every screen.

export type Gender = "male" | "female" | "unspecified";

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "unspecified", label: "Prefer not to say" },
];

const range = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => `${prefix}${String(i + 1).padStart(2, "0")}`);

// m00 / f00 are Testopy's signature characters (cut from the supplied
// reference image, public/images/avatars/download.png) and are the default
// for male and female accounts. Must match utils/avatars.js in the backend.
export const SIGNATURE: Partial<Record<Gender, string>> = { male: "m00", female: "f00" };

// Still valid (images kept) for anyone who already picked one, but not
// offered in the gallery — duplicates of the student character.
const RETIRED = ["m02", "f02"];
const offered = (ids: string[]) => ids.filter((id) => !RETIRED.includes(id));

export const AVATARS: Record<Gender, string[]> = {
  male: ["m00", ...offered(range("m", 12))],
  female: ["f00", ...offered(range("f", 12))],
  unspecified: range("n", 6),
};

const ALL = new Set([...Object.values(AVATARS).flat(), ...RETIRED]);

/** Accessible description of each avatar (used as alt text in the picker). */
export const AVATAR_LABELS: Record<string, string> = {
  m00: "Testopy signature avatar: bearded, purple hoodie",
  f00: "Testopy signature avatar: long wavy hair, purple top",
  m01: "Student, short hair, medium skin tone",
  m02: "Student, short hair, medium-dark skin tone",
  m03: "Silver hair, medium-light skin tone",
  m04: "Short hair, dark skin tone",
  m05: "Professional in a suit, medium skin tone",
  m06: "Professional in a suit, light skin tone",
  m07: "Bearded, medium-dark skin tone",
  m08: "Bearded, medium skin tone",
  m09: "Curly hair, medium-light skin tone",
  m10: "Wearing a turban, medium skin tone",
  m11: "Teacher, medium-dark skin tone",
  m12: "Scientist, medium-light skin tone",
  f01: "Student, medium skin tone",
  f02: "Student, medium-dark skin tone",
  f03: "Wearing a turban, medium-light skin tone",
  f04: "Long hair, dark skin tone",
  f05: "Professional, medium skin tone",
  f06: "Professional, light skin tone",
  f07: "Curly hair, medium-dark skin tone",
  f08: "Wearing a headscarf, medium skin tone",
  f09: "Red hair, medium-light skin tone",
  f10: "Teacher, medium-light skin tone",
  f11: "Scientist, medium-dark skin tone",
  f12: "Long hair, medium skin tone",
  n01: "Student, medium skin tone",
  n02: "Short hair, medium-dark skin tone",
  n03: "Professional, medium-dark skin tone",
  n04: "Teacher, medium skin tone",
  n05: "Scientist, medium-light skin tone",
  n06: "Curly hair, medium skin tone",
};

export const isAvatarId = (id: unknown): id is string => typeof id === "string" && ALL.has(id);

export const isGender = (g: unknown): g is Gender =>
  g === "male" || g === "female" || g === "unspecified";

/** The collection offered to a user; unknown/missing gender gets the neutral one. */
export const avatarsFor = (gender?: string | null) =>
  isGender(gender) ? AVATARS[gender] : AVATARS.unspecified;

// 32-bit FNV-1a — must match utils/avatars.js in the backend.
function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function defaultAvatarFor(
  gender: string | null | undefined,
  seed: string | null | undefined,
) {
  if (isGender(gender) && SIGNATURE[gender]) return SIGNATURE[gender] as string;
  // No signature neutral character: spread neutral users over the set.
  const list = avatarsFor(gender);
  return list[hash(String(seed ?? "")) % list.length];
}

export type AvatarUser = {
  id?: string;
  _id?: string;
  avatar?: string | null;
  gender?: string | null;
};

/** The avatar to show: the saved one, else the same stable default the API gives. */
export function resolveAvatar(user: AvatarUser | null | undefined) {
  if (isAvatarId(user?.avatar)) return user!.avatar as string;
  return defaultAvatarFor(user?.gender, user?._id ?? user?.id);
}

export const avatarUrl = (id: string) => `/images/avatars/${id}.webp`;
