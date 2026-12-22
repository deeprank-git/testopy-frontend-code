import { describe, expect, it } from "vitest";
import { splitScripts } from "./script-lang";

describe("splitScripts", () => {
  it("marks Devanagari as hi and Bengali as bn, keeping everything else", () => {
    expect(splitScripts("in English, हिन्दी and বাংলা.")).toEqual([
      { text: "in English, " },
      { text: "हिन्दी", lang: "hi" },
      { text: " and " },
      { text: "বাংলা", lang: "bn" },
      { text: "." },
    ]);
  });

  it("keeps a multi-word run in one piece", () => {
    expect(splitScripts("नमस्ते दुनिया!")).toEqual([
      { text: "नमस्ते दुनिया", lang: "hi" },
      { text: "!" },
    ]);
  });

  it("returns plain text as one piece, and nothing for empty text", () => {
    expect(splitScripts("Hello")).toEqual([{ text: "Hello" }]);
    expect(splitScripts("")).toEqual([]);
  });
});
