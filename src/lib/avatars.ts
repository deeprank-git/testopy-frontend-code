// Illustrated profile avatars. The backend stores only the id and validates
// it against the same list in utils/avatars.js.

export type Gender = "male" | "female" | "unspecified";

export const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "unspecified", label: "Prefer not to say" },
];

// Testopy's two signature characters (cut from the supplied reference
// image, public/images/avatars/download.png). Must match utils/avatars.js in
// the backend.
export const AVATARS = ["m00", "f00"] as const;

const ALL = new Set<string>(AVATARS);

/** Accessible description of each avatar (used as alt text in the picker). */
export const AVATAR_LABELS: Record<string, string> = {
  m00: "Male avatar: bearded, purple hoodie",
  f00: "Female avatar: long wavy hair, purple top",
};

export const isAvatarId = (id: unknown): id is string => typeof id === "string" && ALL.has(id);

export const isGender = (g: unknown): g is Gender =>
  g === "male" || g === "female" || g === "unspecified";

/** Female accounts get the female avatar; everyone else the male one. */
export function defaultAvatarFor(gender: string | null | undefined) {
  return gender === "female" ? "f00" : "m00";
}

export type AvatarUser = {
  id?: string;
  _id?: string;
  avatar?: string | null;
  gender?: string | null;
};

/**
 * The avatar to show: the saved one, else the default for their gender.
 * Ids from the retired gallery (m01, n03…) fall back to the default.
 */
export function resolveAvatar(user: AvatarUser | null | undefined) {
  if (isAvatarId(user?.avatar)) return user!.avatar as string;
  return defaultAvatarFor(user?.gender);
}

export const avatarUrl = (id: string) => `/images/avatars/${id}.webp`;
