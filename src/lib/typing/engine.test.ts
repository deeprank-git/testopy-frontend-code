import { describe, expect, it } from "vitest";
import {
  EMPTY_STATE,
  applyKey,
  currentWordParts,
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

describe("currentWordParts", () => {
  it("splits a correct prefix from the rest", () => {
    expect(currentWordParts("education", "edu")).toEqual({
      done: "edu",
      error: "",
      rest: "cation",
      extra: "",
    });
  });
  it("marks from the first mistake up to the caret as an error", () => {
    expect(currentWordParts("important", "importnt")).toEqual({
      done: "import",
      error: "an",
      rest: "t",
      extra: "",
    });
  });
  it("shows extra typed letters after the word", () => {
    expect(currentWordParts("role", "roles")).toEqual({
      done: "role",
      error: "",
      rest: "",
      extra: "s",
    });
  });
  it("never splits a Hindi letter cluster", () => {
    // typed भ of भा: the whole cluster counts as in progress, not an error
    expect(currentWordParts("भारत", "भ")).toEqual({ done: "भा", error: "", rest: "रत", extra: "" });
    expect(currentWordParts("संविधान", "सं")).toEqual({
      done: "सं",
      error: "",
      rest: "विधान",
      extra: "",
    });
  });
  it("handles an empty partial", () => {
    expect(currentWordParts("ভারত", "")).toEqual({ done: "", error: "", rest: "ভারত", extra: "" });
  });
});
