import { describe, expect, it } from "vitest";
import { remingtonToUnicode, type KeyPress } from "./remington";

// US-keyboard character → physical key, so tests can be written the way a
// Remington typist thinks ("dk;Z" = कार्य).
const US: Record<string, [string, boolean]> = {};
const rows: [string, string, string][] = [
  [
    "`1234567890-=",
    "~!@#$%^&*()_+",
    "Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal",
  ],
  [
    "qwertyuiop[]\\",
    "QWERTYUIOP{}|",
    "KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash",
  ],
  ["asdfghjkl;'", 'ASDFGHJKL:"', "KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote"],
  ["zxcvbnm,./", "ZXCVBNM<>?", "KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash"],
];
for (const [plain, shifted, codes] of rows) {
  codes.split(" ").forEach((code, i) => {
    US[plain[i]] = [code, false];
    US[shifted[i]] = [code, true];
  });
}
US[" "] = ["Space", false];
const keys = (typed: string): KeyPress[] =>
  [...typed].map((ch) => {
    const [code, shift] = US[ch];
    return { code, shift };
  });
const convert = (typed: string) => remingtonToUnicode(keys(typed));

describe("remingtonToUnicode", () => {
  it.each([
    ["Hkkjr", "भारत"],
    ["fganh", "हिंदी"],
    ["Kku", "ज्ञान"],
    ["izse", "प्रेम"],
    ["fiz;", "प्रिय"],
    ["dk;Z", "कार्य"],
    ["fdZ", "र्कि"],
    ["vk", "आ"],
    ["vks", "ओ"],
    ["vkS", "औ"],
    ["bZ", "ई"],
    ["mq", "ऊ"],
    [",s", "ऐ"],
    ["cPpk", "बच्चा"],
    ["Lo", "स्व"],
    ["fo~ky;", "विद्यालय"],
    ["nks", "दो"],
    ["nkS", "दौ"],
    ["vkWuykbu", "ऑनलाइन"],
    ["MkWDVj", "डॉक्टर"],
    ["vacsMdj", "अंबेडकर"],
    ["/keZfujis{k", "धर्मनिरपेक्ष"],
    ["Hkkjr ,d egku ns'k gS!", "भारत एक महान देश है।"],
    ["!!", "॥"],
    ["f", "ि"],
    ["Z", "र्"],
  ])("%s → %s", (typed, expected) => {
    expect(convert(typed)).toBe(expected);
  });

  it("returns an empty string for no keys", () => {
    expect(remingtonToUnicode([])).toBe("");
  });

  it("leaves ि in front of an unfinished conjunct", () => {
    expect(convert("fL")).toBe("िस्");
    expect(convert("fLo")).toBe("स्वि");
  });

  it("supports backspace by dropping the last key", () => {
    const k = keys("fdZ");
    expect(remingtonToUnicode(k.slice(0, -1))).toBe("कि");
  });

  it("ignores unknown keys", () => {
    expect(remingtonToUnicode([{ code: "Tab", shift: false }, ...keys("d")])).toBe("क");
  });
});
