import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  AVATARS,
  AVATAR_LABELS,
  avatarUrl,
  avatarsFor,
  defaultAvatarFor,
  resolveAvatar,
} from "./avatars";

describe("avatars", () => {
  // Same fixture as the backend's tests/avatars.test.js.
  it("picks the same defaults as the backend", () => {
    expect(defaultAvatarFor("male", "5f1d2c3b4a5968778695a4b3")).toBe("m00");
    expect(defaultAvatarFor("female", "5f1d2c3b4a5968778695a4b3")).toBe("f00");
    expect(defaultAvatarFor("unspecified", "5f1d2c3b4a5968778695a4b3")).toBe("n01");
    expect(defaultAvatarFor("unspecified", "6a0000000000000000000abd")).toBe("n06");
  });

  it("gives an unknown gender the neutral collection", () => {
    expect(avatarsFor(undefined)).toBe(AVATARS.unspecified);
    expect(avatarsFor("")).toBe(AVATARS.unspecified);
    expect(AVATARS.unspecified).toContain(defaultAvatarFor(null, "abc"));
  });

  it("keeps a saved avatar, ignores junk, and accepts id or _id", () => {
    expect(resolveAvatar({ id: "x", gender: "male", avatar: "f03" })).toBe("f03");
    expect(AVATARS.male).toContain(
      resolveAvatar({ _id: "x", gender: "male", avatar: "javascript:1" }),
    );
    expect(resolveAvatar({ id: "abc", gender: "female" })).toBe(
      resolveAvatar({ _id: "abc", gender: "female" }),
    );
  });

  it("has an image and a distinct label for every avatar", () => {
    const all = Object.values(AVATARS).flat();
    expect(all).toHaveLength(30); // 12 male (incl. m00) + 12 female (incl. f00) + 6 neutral
    for (const id of all) {
      expect(existsSync(join("public", avatarUrl(id))), id).toBe(true);
      expect(AVATAR_LABELS[id]).toBeTruthy();
    }
    for (const list of Object.values(AVATARS)) {
      const labels = list.map((id) => AVATAR_LABELS[id]);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });
});
