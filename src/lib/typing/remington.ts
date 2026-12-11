// Remington GAIL key presses (typewriter order) → Unicode Devanagari.
//
// The typed key outputs are joined, then normalised in passes:
//   1. half-letter + ा  → full letter                        (Hk → भ)
//   2. इ + reph          → ई                                 (bZ → ई)
//   3. ि typed before a consonant cluster moves after it     (fd → कि)
//   4. reph typed after a syllable moves before its cluster   (dk;Z → कार्य)
//   5. vowel/sign compositions                               (vk → आ, vks → ओ, …)
// Converting the whole key list again on every press keeps Backspace simple:
// drop the last key and convert again.

import { REMINGTON_GAIL, REPH, keyOutput } from "./layouts";

export type KeyPress = { code: string; shift: boolean };

const C = "[\\u0915-\\u0939\\u0958-\\u095F]\\u093C?";
const CLUSTER = `(?:${C}\\u094D)*${C}`;
const SIGNS = "[\\u093E-\\u094C\\u0901-\\u0903\\u0945]*";
// Only move ि once the cluster is complete (not followed by a halant).
const I_BEFORE = new RegExp(`\\u093F(${CLUSTER})(?!\\u094D)`, "g");
const REPH_AFTER = new RegExp(`(${CLUSTER})(${SIGNS})${REPH}`, "g");

const COMPOSE: [string, string][] = [
  ["अा", "आ"],
  ["आे", "ओ"],
  ["आै", "औ"],
  ["आॅ", "ऑ"],
  ["उु", "ऊ"],
  ["एे", "ऐ"],
  ["एॅ", "ऍ"],
  ["ाॅ", "ॉ"],
  ["ाे", "ो"],
  ["ाै", "ौ"],
  ["ॅं", "ँ"],
  ["ंॅ", "ँ"],
  ["ृृ", "ॄ"],
  ["।।", "॥"],
  ["‘‘", "“"],
  ["’’", "”"],
];

const output = (k: KeyPress) =>
  k.code === "Space" ? " " : (keyOutput(REMINGTON_GAIL, k.code, k.shift) ?? "");

export function remingtonToUnicode(keys: KeyPress[]): string {
  let s = keys.map(output).join("");
  s = s.replace(/\u094D\u093E/g, "");
  s = s.replaceAll(`इ${REPH}`, "ई");
  s = s.replace(I_BEFORE, "$1ि");
  s = s.replace(REPH_AFTER, "र्$1$2");
  for (const [from, to] of COMPOSE) s = s.replaceAll(from, to);
  return s.replaceAll(REPH, "र्");
}
