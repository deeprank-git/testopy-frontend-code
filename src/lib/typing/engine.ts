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

type Item = {
  e: number[];
  t: number[];
  status: "correct" | "minor" | "major" | "missing" | "extra";
};

/**
 * Alignment ops → judged items, folding SSC-style half mistakes (spacing
 * errors, two swapped words, a word typed twice) into one minor item. Same
 * code as the server's classifyOps (utils/typingScore.js).
 */
function classifyOps(ops: Op[], exp: string[], typ: string[]): Item[] {
  const items: Item[] = [];
  const L = (w: string | undefined) => loose(w ?? "");
  const same = (x: string, y: string) => x !== "" && x === y;
  for (let k = 0; k < ops.length; k++) {
    const a = ops[k];
    const b = ops[k + 1];
    if (b) {
      const es = [a.e, b.e].filter((x): x is number => x !== null);
      const ts = [a.t, b.t].filter((x): x is number => x !== null);
      const joined =
        es.length === 2 && ts.length === 1 && same(L(typ[ts[0]]), L(exp[es[0]]) + L(exp[es[1]]));
      const split =
        es.length === 1 && ts.length === 2 && same(L(typ[ts[0]]) + L(typ[ts[1]]), L(exp[es[0]]));
      const swapped =
        a.e !== null &&
        a.t !== null &&
        b.e !== null &&
        b.t !== null &&
        L(exp[a.e]) !== L(exp[b.e]) &&
        same(L(typ[a.t]), L(exp[b.e])) &&
        same(L(typ[b.t]), L(exp[a.e]));
      if (joined || split || swapped) {
        items.push({ e: es, t: ts, status: "minor" });
        k++;
        continue;
      }
    }
    if (
      a.e === null &&
      a.t !== null &&
      (same(L(typ[a.t]), L(typ[a.t - 1])) || same(L(typ[a.t]), L(typ[a.t + 1])))
    ) {
      items.push({ e: [], t: [a.t], status: "minor" });
      continue;
    }
    const es = a.e === null ? [] : [a.e];
    const ts = a.t === null ? [] : [a.t];
    let status: Item["status"];
    if (a.e !== null && a.t !== null) {
      const ew = exp[a.e];
      const tw = typ[a.t];
      status = ew === tw ? "correct" : loose(ew) === loose(tw) ? "minor" : "major";
    } else status = a.t === null ? "missing" : "extra";
    items.push({ e: es, t: ts, status });
  }
  return items;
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
  for (const item of classifyOps(ops, reach, doneWords)) {
    const state: WordState =
      item.status === "correct" ? "correct" : item.status === "minor" ? "minor" : "wrong";
    if (state === "correct") correct++;
    else if (state === "minor") minor++;
    else major++;
    for (const e of item.e) wordStates[e] = state;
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

const graphemes = (s: string): string[] =>
  graphemeSegmenter ? Array.from(graphemeSegmenter.segment(s), (g) => g.segment) : Array.from(s);

/** normalizeText without collapsing/trimming spaces: every typed space counts. */
const normalizeTyped = (text: string) =>
  String(text ?? "")
    .normalize("NFC")
    .replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[\u09E6-\u09EF]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/\u09A4\u09CD\u200D/g, "\u09CE")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s/g, " ");

export type CharState = "correct" | "wrong" | "pending";

/**
 * Character-by-character view of the passage, like the exam screen: typed
 * letter n is compared with passage letter n, and Space is just a character
 * (no jumping between words). "Letter" = a whole cluster (grapheme), so a
 * Hindi/Bengali syllable still being typed (भ on the way to भा) isn't marked
 * wrong. Scoring stays word-based on the server.
 */
export function charStates(passage: string, typed: string) {
  const chars = graphemes(normalizeText(passage));
  const got = graphemes(normalizeTyped(typed));
  const states: CharState[] = chars.map((c, i) => {
    if (i >= got.length) return "pending";
    if (got[i] === c) return "correct";
    // The last typed cluster may be unfinished.
    if (i === got.length - 1 && c.startsWith(got[i])) return "correct";
    return "wrong";
  });
  return {
    chars,
    states,
    caret: Math.min(got.length, chars.length),
    extra: got.slice(chars.length).join(""),
  };
}
