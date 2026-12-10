import { describe, expect, it } from "vitest";
import {
  INSCRIPT_BENGALI,
  INSCRIPT_HINDI,
  KEY_ROWS,
  REMINGTON_GAIL,
  REPH,
  keyOutput,
} from "./layouts";

const ALL_CODES = KEY_ROWS.flat();

describe("key tables", () => {
  it("lists the 47 printable keys of a US keyboard", () => {
    expect(ALL_CODES).toHaveLength(47);
    expect(new Set(ALL_CODES).size).toBe(47);
  });

  it("covers every key in Remington and Hindi Inscript", () => {
    for (const code of ALL_CODES) {
      expect(REMINGTON_GAIL[code], code).toBeDefined();
      expect(INSCRIPT_HINDI[code], code).toBeDefined();
    }
  });

  it("covers every Bengali key except the two Windows leaves empty", () => {
    const missing = ALL_CODES.filter((c) => !INSCRIPT_BENGALI[c]);
    expect(missing.sort()).toEqual(["Backslash", "KeyZ"]);
  });

  it("only uses codes from the key rows", () => {
    for (const table of [REMINGTON_GAIL, INSCRIPT_HINDI, INSCRIPT_BENGALI]) {
      for (const code of Object.keys(table)) expect(ALL_CODES).toContain(code);
    }
  });

  it("maps Remington GAIL keys", () => {
    expect(keyOutput(REMINGTON_GAIL, "KeyD", false)).toBe("क");
    expect(keyOutput(REMINGTON_GAIL, "KeyK", true)).toBe("ज्ञ");
    expect(keyOutput(REMINGTON_GAIL, "KeyZ", true)).toBe(REPH);
    expect(keyOutput(REMINGTON_GAIL, "KeyF", false)).toBe("ि");
  });

  it("maps Hindi Inscript keys", () => {
    expect(keyOutput(INSCRIPT_HINDI, "KeyK", false)).toBe("क");
    expect(keyOutput(INSCRIPT_HINDI, "KeyE", true)).toBe("आ");
    expect(keyOutput(INSCRIPT_HINDI, "KeyD", false)).toBe("्");
    expect(keyOutput(INSCRIPT_HINDI, "Period", true)).toBe("।");
  });

  it("maps Bengali Inscript keys", () => {
    expect(keyOutput(INSCRIPT_BENGALI, "KeyK", false)).toBe("ক");
    expect(keyOutput(INSCRIPT_BENGALI, "KeyM", true)).toBe("শ");
    expect(keyOutput(INSCRIPT_BENGALI, "Slash", true)).toBe("য়");
    expect(keyOutput(INSCRIPT_BENGALI, "Backquote", false)).toBe("ৎ");
    expect(keyOutput(INSCRIPT_BENGALI, "Period", true)).toBe("।");
  });

  it("returns undefined for unmapped keys and empty shift slots", () => {
    expect(keyOutput(INSCRIPT_HINDI, "Tab", false)).toBeUndefined();
    expect(keyOutput(INSCRIPT_BENGALI, "KeyV", true)).toBeUndefined();
  });

  it("stores outputs in NFC", () => {
    for (const table of [REMINGTON_GAIL, INSCRIPT_HINDI, INSCRIPT_BENGALI]) {
      for (const pair of Object.values(table)) {
        for (const out of pair) if (out && out !== REPH) expect(out.normalize("NFC")).toBe(out);
      }
    }
  });
});
