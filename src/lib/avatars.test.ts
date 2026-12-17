import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AVATARS, AVATAR_LABELS, avatarUrl, defaultAvatarFor, resolveAvatar } from "./avatars";

describe("avatars", () => {
  it("offers only the male and female signature avatars", () => {
    expect([...AVATARS]).toEqual(["m00", "f00"]);
  });

  it("defaults female accounts to f00 and everyone else to m00", () => {
    expect(defaultAvatarFor("female")).toBe("f00");
    expect(defaultAvatarFor("male")).toBe("m00");
    expect(defaultAvatarFor("unspecified")).toBe("m00");
    expect(defaultAvatarFor(undefined)).toBe("m00");
  });

  it("keeps a saved avatar, and falls back for junk or retired ids", () => {
    expect(resolveAvatar({ gender: "male", avatar: "f00" })).toBe("f00");
    expect(resolveAvatar({ gender: "female", avatar: "m00" })).toBe("m00");
    expect(resolveAvatar({ gender: "female", avatar: "f03" })).toBe("f00");
    expect(resolveAvatar({ gender: "male", avatar: "n02" })).toBe("m00");
    expect(resolveAvatar({ gender: "male", avatar: "javascript:1" })).toBe("m00");
    expect(resolveAvatar(null)).toBe("m00");
  });

  it("has an image and a label for every avatar", () => {
    for (const id of AVATARS) {
      expect(existsSync(join("public", avatarUrl(id))), id).toBe(true);
      expect(AVATAR_LABELS[id]).toBeTruthy();
    }
  });
});
