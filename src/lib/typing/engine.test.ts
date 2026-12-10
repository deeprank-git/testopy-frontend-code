import { describe, expect, it } from "vitest";
import {
  EMPTY_STATE,
  applyKey,
  charStates,
  liveStats,
  normalizeText,
  type EngineState,
  type KeyInput,
} from "./engine";

const k = (code: string, extra: Partial<KeyInput> = {}): KeyInput => ({
  code,
  key: "x",
  shift: false,
  ctrl: false,
  alt: false,
  meta: false,
  altGr: false,
  ...extra,
});

const run = (
  layout: Parameters<typeof applyKey>[1],
  lang: Parameters<typeof applyKey>[2],
  inputs: KeyInput[],
  allowBackspace = true,
) =>
  inputs.reduce<EngineState>(
    (s, e) => applyKey(s, layout, lang, e, allowBackspace) ?? s,
    EMPTY_STATE,
  ).text;

describe("applyKey — Inscript", () => {
  it("types Hindi and Bengali in logical order", () => {
    expect(run("inscript", "hi", [k("KeyK"), k("KeyE")])).toBe("का");
    expect(run("inscript", "bn", [k("KeyK"), k("KeyE")])).toBe("কা");
    expect(run("inscript", "hi", [k("KeyK"), k("KeyF")])).toBe("कि");
  });

  it("deletes one code point on Backspace", () => {
    expect(run("inscript", "hi", [k("KeyK"), k("KeyE"), k("Backspace")])).toBe("क");
  });

  it("ignores Backspace when it's not allowed", () => {
    expect(run("inscript", "hi", [k("KeyK"), k("Backspace")], false)).toBe("क");
  });

  it("types spaces and treats Enter as a space", () => {
    expect(run("inscript", "hi", [k("KeyK"), k("Space"), k("KeyK"), k("Enter")])).toBe("क क ");
  });

  it("accepts AltGr+I for ৎ in Bengali, like Windows", () => {
    expect(run("inscript", "bn", [k("KeyI", { altGr: true })])).toBe("ৎ");
  });

  it("swallows printable keys with no mapping", () => {
    const s = applyKey(EMPTY_STATE, "inscript", "bn", k("KeyZ", { key: "z" }), true);
    expect(s).toEqual(EMPTY_STATE);
  });
});

describe("applyKey — Remington", () => {
  const word = [k("KeyH", { shift: true }), k("KeyK"), k("KeyK"), k("KeyJ"), k("KeyR")];

  it("converts the whole key list", () => {
    expect(run("remington_gail", "hi", word)).toBe("भारत");
  });

  it("removes the last key on Backspace", () => {
    expect(run("remington_gail", "hi", [...word, k("Backspace")])).toBe("भार");
  });
});

describe("applyKey — not handled", () => {
  it("leaves shortcuts, Tab and arrows to the browser", () => {
    expect(applyKey(EMPTY_STATE, "inscript", "hi", k("KeyA", { ctrl: true }), true)).toBeNull();
    expect(applyKey(EMPTY_STATE, "inscript", "hi", k("Tab", { key: "Tab" }), true)).toBeNull();
    expect(
      applyKey(EMPTY_STATE, "remington_gail", "hi", k("ArrowLeft", { key: "ArrowLeft" }), true),
    ).toBeNull();
  });

  it("never handles native layouts", () => {
    expect(applyKey(EMPTY_STATE, "qwerty", "en", k("KeyA"), true)).toBeNull();
    expect(applyKey(EMPTY_STATE, "own", "hi", k("KeyA"), true)).toBeNull();
  });
});

describe("normalizeText", () => {
  it("matches the server's rules", () => {
    expect(normalizeText("  a \n b\t c ")).toBe("a b c");
    expect(normalizeText("२०२६ ২০২৬")).toBe("2026 2026");
    expect(normalizeText("উত্\u200Dসব")).toBe("উৎসব");
    expect(normalizeText("क़")).toBe(normalizeText("क़"));
  });
});

describe("liveStats", () => {
  const passage = "one two three four";

  it("marks finished words and the current word", () => {
    const s = liveStats(passage, "one twx thr", 60);
    expect(s.wordStates).toEqual(["correct", "wrong", "current", "pending"]);
    expect(s.currentIndex).toBe(2);
    expect(s.typedWords).toBe(3);
    expect(s.wpm).toBe(3);
    expect(s.accuracy).toBe(50);
  });

  it("flags the current word when it no longer matches", () => {
    expect(liveStats(passage, "one tx", 60).wordStates[1]).toBe("current-error");
  });

  it("moves to the next word after a space", () => {
    const s = liveStats(passage, "one two ", 30);
    expect(s.wordStates).toEqual(["correct", "correct", "current", "pending"]);
    expect(s.wpm).toBe(4);
    expect(s.cpm).toBe(14);
  });

  it("starts at 100% with nothing typed", () => {
    expect(liveStats(passage, "", 0)).toMatchObject({
      typedWords: 0,
      wpm: 0,
      cpm: 0,
      accuracy: 100,
      currentIndex: 0,
    });
  });

  it("handles typing past the end of the passage", () => {
    const s = liveStats("a b", "a b c d", 60);
    expect(s.wordStates).toEqual(["correct", "correct"]);
    expect(s.currentIndex).toBe(2);
  });
});

describe("liveStats alignment (matches the server)", () => {
  it("keeps going after a skipped word instead of marking everything wrong", () => {
    const s = liveStats("one two three four five", "one three four ", 60);
    expect(s.wordStates).toEqual(["correct", "wrong", "correct", "correct", "current"]);
    expect(s.currentIndex).toBe(4);
    expect(s.accuracy).toBe(75);
  });

  it("absorbs an extra word", () => {
    const s = liveStats("one two three", "one extra two ", 60);
    expect(s.wordStates).toEqual(["correct", "correct", "current"]);
    expect(s.accuracy).toBe(66.7);
  });

  it("shows case/punctuation slips as minor, worth half", () => {
    const s = liveStats("India, is great.", "india is ", 60);
    expect(s.wordStates).toEqual(["minor", "correct", "current"]);
    expect(s.accuracy).toBe(75);
  });
});

describe("charStates (character by character, like the exam screen)", () => {
  const C = "correct",
    W = "wrong",
    P = "pending";
  it("moves one character per key", () => {
    expect(charStates("ab cd", "ab")).toMatchObject({
      states: [C, C, P, P, P],
      caret: 2,
      extra: "",
    });
  });
  it("Space in the middle of a word is a wrong character, not a jump to the next word", () => {
    expect(charStates("ab cd", "a ")).toMatchObject({ states: [C, W, P, P, P], caret: 2 });
  });
  it("a letter where the space should be is wrong, and the caret moves on into the next word", () => {
    expect(charStates("ab cd", "abc")).toMatchObject({ states: [C, C, W, P, P], caret: 3 });
    expect(charStates("ab cd", "abcc")).toMatchObject({ states: [C, C, W, C, P], caret: 4 });
  });
  it("keeps typing past the end as extra", () => {
    expect(charStates("ab", "abxy")).toMatchObject({ states: [C, C], caret: 2, extra: "xy" });
  });
  it("Backspace just shortens the text", () => {
    expect(charStates("ab cd", "ab c")).toMatchObject({ states: [C, C, C, C, P], caret: 4 });
  });
  it("treats a newline (Enter) as a space but doesn't collapse double spaces", () => {
    expect(charStates("ab cd", "ab\nc")).toMatchObject({ states: [C, C, C, C, P] });
    expect(charStates("ab cd", "ab  ")).toMatchObject({ states: [C, C, C, W, P], caret: 4 });
  });
  it("works on whole letter clusters in Hindi, without flagging a half-typed one", () => {
    const r = charStates("भारत का", "भ");
    expect(r.chars.slice(0, 3)).toEqual(["भा", "र", "त"]);
    expect(r.states.slice(0, 2)).toEqual([C, P]);
    expect(r.caret).toBe(1);
    expect(charStates("भारत का", "भी").states[0]).toBe(W);
    expect(charStates("भारत का", "भारत क").states).toEqual([C, C, C, C, C]);
  });
});

describe("liveStats half mistakes (same rules as the server)", () => {
  const P = "The Constitution of India is the supreme law";
  it("missing space = half", () => {
    expect(liveStats(P, "The Constitution ofIndia is ", 60).accuracy).toBe(87.5);
  });
  it("extra space inside a word = half", () => {
    expect(liveStats(P, "The Consti tution of ", 60).accuracy).toBe(83.3);
  });
  it("swapped words = half", () => {
    expect(liveStats(P, "The Constitution India of is ", 60).accuracy).toBe(87.5);
  });
  it("repeated word = half", () => {
    expect(liveStats(P, "The Constitution of of India ", 60).accuracy).toBe(90);
  });
});
