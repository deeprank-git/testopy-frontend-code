// Pure typing-engine helpers: turn physical key presses into text for the
// converted layouts (Remington GAIL, Inscript), and compute the live stats
// shown while typing. The final result always comes from the server
// (testopy-backend-code/utils/typingScore.js); liveStats uses the same word
// alignment on the words finished so far, so the colours agree with the result.

import { ALTGR_KEYS, INSCRIPT_BENGALI, INSCRIPT_HINDI, REMINGTON_GAIL, keyOutput } from "./layouts";
import { remingtonToUnicode, type KeyPress } from "./remington";

export type Layout = "qwerty" | "remington_gail" | "inscript" | "own";
export type Language = "en" | "hi" | "bn";

/** keys: the Remington key list (text is derived from it); unused for Inscript. */
export type EngineState = { keys: KeyPress[]; text: string };
export const EMPTY_STATE: EngineState = { keys: [], text: "" };

export type KeyInput = {
  code: string;
  key: string;
  shift: boolean;
  ctrl: boolean;
  alt: boolean;
  meta: boolean;
  /** AltGr (right Alt); on Windows it also reports ctrl + alt. */
  altGr: boolean;
};

export const isConvertedLayout = (l: Layout) => l === "remington_gail" || l === "inscript";
export const inscriptTable = (lang: Language) =>
  lang === "bn" ? INSCRIPT_BENGALI : INSCRIPT_HINDI;

const dropLastCodePoint = (s: string) => Array.from(s).slice(0, -1).join("");

/**
 * Apply one key press to a converted-layout state. Returns the new state
 * (possibly unchanged — the caller should then still preventDefault), or null
 * when the key isn't ours to handle (shortcuts, Tab, arrows, native layouts).
 */
export function applyKey(
  state: EngineState,
  layout: Layout,
  lang: Language,
  e: KeyInput,
  allowBackspace: boolean,
): EngineState | null {
  if (!isConvertedLayout(layout)) return null;
  const remington = layout === "remington_gail";

  const append = (out: string, key: KeyPress): EngineState => {
    if (!remington) return { keys: state.keys, text: state.text + out };
    const keys = [...state.keys, key];
    return { keys, text: remingtonToUnicode(keys) };
  };

  if (e.altGr) {
    const out = remington ? undefined : ALTGR_KEYS[lang as "hi" | "bn"]?.[e.code];
    return out ? append(out, { code: e.code, shift: e.shift }) : state;
  }
  if (e.ctrl || e.alt || e.meta) return null;

  if (e.code === "Backspace") {
    if (!allowBackspace) return state;
    if (!remington) return { keys: state.keys, text: dropLastCodePoint(state.text) };
    const keys = state.keys.slice(0, -1);
    return { keys, text: remingtonToUnicode(keys) };
  }
  if (e.code === "Space" || e.code === "Enter" || e.code === "NumpadEnter") {
    return append(" ", { code: "Space", shift: false });
  }

  if (remington) {
    if (REMINGTON_GAIL[e.code]) return append("", { code: e.code, shift: e.shift });
  } else {
    const out = keyOutput(inscriptTable(lang), e.code, e.shift);
    if (out) return append(out, { code: e.code, shift: e.shift });
  }
  // A printable key without a mapping: swallow it so no Latin letter slips in.
  return e.key.length === 1 ? state : null;
}

// ─── Text + live stats ────────────────────────────────────────────────────

/** Same rules as the server's normalizeText (utils/typingScore.js). */
export const normalizeText = (text: string) =>
  String(text ?? "")
    .normalize("NFC")
    .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[\u09E6-\u09EF]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/\u09A4\u09CD\u200D/g, "\u09CE")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const splitWords = (text: string) => {
  const t = normalizeText(text);
  return t ? t.split(" ") : [];
};

export type WordState = "correct" | "minor" | "wrong" | "current" | "current-error" | "pending";

export type LiveStats = {
  wordStates: WordState[];
  currentIndex: number;
  typedWords: number;
  wpm: number;
  cpm: number;
  accuracy: number;
};

const round1 = (n: number) => Math.round(n * 10) / 10;

const loose = (w: string) => w.toLowerCase().replace(/[\p{P}\p{S}]/gu, "");

type Op = { e: number | null; t: number | null };

/**
 * Semi-global word alignment, same as the server's: every typed word is used,
 * the passage may stop early. Returns ops in order plus the passage position
 * reached (the next word to type).
 */
function align(exp: string[], typ: string[]): { ops: Op[]; end: number } {
  const n = exp.length;
  const m = typ.length;
  const W = n + 1;
  const ek = exp.map(loose);
  const tk = typ.map(loose);
  const D = new Uint32Array((m + 1) * W);
  for (let j = 0; j <= n; j++) D[j] = j;
  for (let i = 1; i <= m; i++) {
    D[i * W] = i;
    for (let j = 1; j <= n; j++) {
      const sub = D[(i - 1) * W + j - 1] + (tk[i - 1] === ek[j - 1] ? 0 : 1);
      D[i * W + j] = Math.min(sub, D[(i - 1) * W + j] + 1, D[i * W + j - 1] + 1);
    }
  }
  let end = 0;
  for (let j = 1; j <= n; j++) if (D[m * W + j] <= D[m * W + end]) end = j;

  const ops: Op[] = [];
  let i = m;
  let j = end;
  while (i > 0 || j > 0) {
    const here = D[i * W + j];
    if (i > 0 && j > 0 && here === D[(i - 1) * W + j - 1] + (tk[i - 1] === ek[j - 1] ? 0 : 1)) {
      ops.push({ e: j - 1, t: i - 1 });
      i--;
      j--;
    } else if (i > 0 && here === D[(i - 1) * W + j] + 1) {
      ops.push({ e: null, t: i - 1 });
      i--;
    } else {
      ops.push({ e: j - 1, t: null });
      j--;
    }
  }
  return { ops: ops.reverse(), end };
}

// Skipping more than this many words at once is treated as typing on, which
// keeps the per-keystroke alignment small.
const LOOKAHEAD_WORDS = 40;

export function liveStats(passage: string, typed: string, elapsedSeconds: number): LiveStats {
  const expected = splitWords(passage);
  const words = splitWords(typed);
  const endsWithSpace = /\s$/.test(typed);
  const doneWords = endsWithSpace ? words : words.slice(0, -1);
  const partial = endsWithSpace ? "" : (words[words.length - 1] ?? "");

  const reach = expected.slice(0, Math.min(expected.length, doneWords.length + LOOKAHEAD_WORDS));
  const { ops, end } = doneWords.length ? align(reach, doneWords) : { ops: [], end: 0 };

  const wordStates: WordState[] = expected.map(() => "pending");
  let correct = 0;
  let minor = 0;
  let major = 0;
  for (const { e, t } of ops) {
    if (e !== null && t !== null) {
      const exp = expected[e];
      const got = doneWords[t];
      if (exp === got) {
        correct++;
        wordStates[e] = "correct";
      } else if (loose(exp) === loose(got)) {
        minor++;
        wordStates[e] = "minor";
      } else {
        major++;
        wordStates[e] = "wrong";
      }
    } else {
      major++; // missing or extra word
      if (e !== null) wordStates[e] = "wrong";
    }
  }
  const currentIndex = Math.min(end, expected.length);
  if (currentIndex < expected.length) {
    wordStates[currentIndex] = expected[currentIndex].startsWith(partial)
      ? "current"
      : "current-error";
  }

  const judged = correct + minor + major;
  const minutes = Math.max(elapsedSeconds, 1) / 60;
  const typedWords = words.length;
  return {
    wordStates,
    currentIndex,
    typedWords,
    wpm: elapsedSeconds > 0 ? round1(typedWords / minutes) : 0,
    cpm: elapsedSeconds > 0 ? round1(Array.from(normalizeText(typed)).length / minutes) : 0,
    accuracy: judged ? round1(((correct + minor / 2) / judged) * 100) : 100,
  };
}

const graphemeSegmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

/** Code-unit offsets where each letter cluster (grapheme) of `s` ends. */
function graphemeEnds(s: string): number[] {
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(s), (g) => g.index + g.segment.length);
  }
  const ends: number[] = [];
  let i = 0;
  for (const ch of s) ends.push((i += ch.length));
  return ends;
}

export type WordParts = { done: string; error: string; rest: string; extra: string };

/**
 * How to colour the word being typed: `done` (matches so far), `error` (from
 * the first mistake up to the caret), `rest` (not reached), `extra` (typed
 * past the end). Cuts only at letter-cluster boundaries, so a half-typed
 * Hindi/Bengali syllable stays whole and isn't flagged.
 */
export function currentWordParts(expected: string, partial: string): WordParts {
  let k = 0;
  while (k < expected.length && k < partial.length && expected[k] === partial[k]) k++;
  const ends = [0, ...graphemeEnds(expected)];
  const snapDown = (n: number) => ends.filter((e) => e <= n).pop() ?? 0;
  const snapUp = (n: number) => ends.find((e) => e >= n) ?? expected.length;

  const extra = partial.length > expected.length && k === expected.length ? partial.slice(k) : "";
  if (k === partial.length || extra) {
    const cut = snapUp(k);
    return { done: expected.slice(0, cut), error: "", rest: expected.slice(cut), extra };
  }
  const good = snapDown(k);
  const caret = Math.max(snapUp(Math.min(partial.length, expected.length)), good);
  const errorEnd = caret === good ? snapUp(good + 1) : caret;
  return {
    done: expected.slice(0, good),
    error: expected.slice(good, errorEnd),
    rest: expected.slice(errorEnd),
    extra: "",
  };
}
