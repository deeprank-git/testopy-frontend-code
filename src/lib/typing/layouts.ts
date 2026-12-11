// Key tables for the converted keyboard layouts, keyed by KeyboardEvent.code
// (the physical key), so they work whatever layout the OS is set to.
// Each entry is [normal, shift]; "" = the key does nothing with that modifier.
//
// REMINGTON_GAIL: from SIL's Keyman "remington_gail" keyboard v1.1.2
// (MIT License, © SIL Global) — https://github.com/keymanapp/keyboards
// (release/r/remington_gail). Reordering (ि before the consonant, reph after
// the syllable) is applied separately in remington.ts.
//
// INSCRIPT_HINDI / INSCRIPT_BENGALI: the Windows "Hindi Traditional" and
// "Bengali - INSCRIPT" layouts, checked against SIL's Keyman basic_kbdinhin /
// basic_kbdinben keyboards. Additions where Windows leaves a gap the passages
// need: Bengali । on Shift+Period and ৎ on Backquote (Windows has ৎ on AltGr+I
// only, which the engine also accepts).

export type KeyTable = Record<string, [string, string]>;

/** Private-use marker for the Remington reph key, resolved in remington.ts. */
export const REPH = "\uE000";

/** Physical key rows of a US keyboard, used for the on-screen chart. */
export const KEY_ROWS: string[][] = [
  [
    "Backquote",
    "Digit1",
    "Digit2",
    "Digit3",
    "Digit4",
    "Digit5",
    "Digit6",
    "Digit7",
    "Digit8",
    "Digit9",
    "Digit0",
    "Minus",
    "Equal",
  ],
  [
    "KeyQ",
    "KeyW",
    "KeyE",
    "KeyR",
    "KeyT",
    "KeyY",
    "KeyU",
    "KeyI",
    "KeyO",
    "KeyP",
    "BracketLeft",
    "BracketRight",
    "Backslash",
  ],
  ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote"],
  ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"],
];

export const REMINGTON_GAIL: KeyTable = {
  Backquote: ["़", "द्य"],
  Digit1: ["1", "।"],
  Digit2: ["2", "/"],
  Digit3: ["3", "ः"],
  Digit4: ["4", "*"],
  Digit5: ["5", "-"],
  Digit6: ["6", "‘"],
  Digit7: ["7", "’"],
  Digit8: ["8", "द्ध"],
  Digit9: ["9", "त्र"],
  Digit0: ["0", "ऋ"],
  Minus: [";", "."],
  Equal: ["ृ", "्"],
  KeyQ: ["ु", "फ"],
  KeyW: ["ू", "ॅ"],
  KeyE: ["म", "म्"],
  KeyR: ["त", "त्"],
  KeyT: ["ज", "ज्"],
  KeyY: ["ल", "ल्"],
  KeyU: ["न", "न्"],
  KeyI: ["प", "प्"],
  KeyO: ["व", "व्"],
  KeyP: ["च", "च्"],
  BracketLeft: ["ख्", "क्ष्"],
  BracketRight: [",", "द्व"],
  Backslash: ["(", ")"],
  KeyA: ["ं", "ा"],
  KeyS: ["े", "ै"],
  KeyD: ["क", "क्"],
  KeyF: ["ि", "थ्"],
  KeyG: ["ह", "ळ"],
  KeyH: ["ी", "भ्"],
  KeyJ: ["र", "श्र"],
  KeyK: ["ा", "ज्ञ"],
  KeyL: ["स", "स्"],
  Semicolon: ["य", "रू"],
  Quote: ["श्", "ष्"],
  KeyZ: ["्र", REPH],
  KeyX: ["ग", "ग्"],
  KeyC: ["ब", "ब्"],
  KeyV: ["अ", "ट"],
  KeyB: ["इ", "ठ"],
  KeyN: ["द", "छ"],
  KeyM: ["उ", "ड"],
  Comma: ["ए", "ढ"],
  Period: ["ण्", "झ"],
  Slash: ["ध्", "घ्"],
};

export const INSCRIPT_HINDI: KeyTable = {
  Backquote: ["ॊ", "ऒ"],
  Digit1: ["1", "ऍ"],
  Digit2: ["2", "ॅ"],
  Digit3: ["3", "्र"],
  Digit4: ["4", "र्"],
  Digit5: ["5", "ज्ञ"],
  Digit6: ["6", "त्र"],
  Digit7: ["7", "क्ष"],
  Digit8: ["8", "श्र"],
  Digit9: ["9", "("],
  Digit0: ["0", ")"],
  Minus: ["-", "ः"],
  Equal: ["ृ", "ऋ"],
  KeyQ: ["ौ", "औ"],
  KeyW: ["ै", "ऐ"],
  KeyE: ["ा", "आ"],
  KeyR: ["ी", "ई"],
  KeyT: ["ू", "ऊ"],
  KeyY: ["ब", "भ"],
  KeyU: ["ह", "ङ"],
  KeyI: ["ग", "घ"],
  KeyO: ["द", "ध"],
  KeyP: ["ज", "झ"],
  BracketLeft: ["ड", "ढ"],
  BracketRight: ["़", "ञ"],
  Backslash: ["ॉ", "ऑ"],
  KeyA: ["ो", "ओ"],
  KeyS: ["े", "ए"],
  KeyD: ["्", "अ"],
  KeyF: ["ि", "इ"],
  KeyG: ["ु", "उ"],
  KeyH: ["प", "फ"],
  KeyJ: ["र", "ऱ"],
  KeyK: ["क", "ख"],
  KeyL: ["त", "थ"],
  Semicolon: ["च", "छ"],
  Quote: ["ट", "ठ"],
  KeyZ: ["ॆ", "ऎ"],
  KeyX: ["ं", "ँ"],
  KeyC: ["म", "ण"],
  KeyV: ["न", "ऩ"],
  KeyB: ["व", "ऴ"],
  KeyN: ["ल", "ळ"],
  KeyM: ["स", "श"],
  Comma: [",", "ष"],
  Period: [".", "।"],
  Slash: ["य", "य़"],
};

export const INSCRIPT_BENGALI: KeyTable = {
  Backquote: ["ৎ", ""],
  Digit1: ["1", "অ্যা"],
  Digit2: ["2", ""],
  Digit3: ["3", "্র"],
  Digit4: ["4", "র্"],
  Digit5: ["5", "জ্র"],
  Digit6: ["6", "ত্ষ"],
  Digit7: ["7", "ক্র"],
  Digit8: ["8", "শ্র"],
  Digit9: ["9", "("],
  Digit0: ["0", ")"],
  Minus: ["-", "ঃ"],
  Equal: ["ৃ", "ঋ"],
  KeyQ: ["ৌ", "ঔ"],
  KeyW: ["ৈ", "ঐ"],
  KeyE: ["া", "আ"],
  KeyR: ["ী", "ঈ"],
  KeyT: ["ূ", "ঊ"],
  KeyY: ["ব", "ভ"],
  KeyU: ["হ", "ঙ"],
  KeyI: ["গ", "ঘ"],
  KeyO: ["দ", "ধ"],
  KeyP: ["জ", "ঝ"],
  BracketLeft: ["ড", "ঢ"],
  BracketRight: ["়", "ঞ"],
  KeyA: ["ো", "ও"],
  KeyS: ["ে", "এ"],
  KeyD: ["্", "অ"],
  KeyF: ["ি", "ই"],
  KeyG: ["ু", "উ"],
  KeyH: ["প", "ফ"],
  KeyJ: ["র", ""],
  KeyK: ["ক", "খ"],
  KeyL: ["ত", "থ"],
  Semicolon: ["চ", "ছ"],
  Quote: ["ট", "ঠ"],
  KeyX: ["ং", "ঁ"],
  KeyC: ["ম", "ণ"],
  KeyV: ["ন", ""],
  KeyB: ["ব", ""],
  KeyN: ["ল", ""],
  KeyM: ["স", "শ"],
  Comma: [",", "ষ"],
  Period: [".", "।"],
  Slash: ["য", "য়"],
};

/** AltGr (right Alt) keys the converted layouts accept, as on Windows. */
export const ALTGR_KEYS: Partial<Record<"hi" | "bn", Record<string, string>>> = {
  bn: { KeyI: "ৎ" },
};

export function keyOutput(table: KeyTable, code: string, shift: boolean): string | undefined {
  const out = table[code]?.[shift ? 1 : 0];
  return out ? out : undefined;
}
