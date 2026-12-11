import { isConvertedLayout } from "./engine";
import { LANGUAGE_LABELS, LAYOUT_LABELS, formatDuration, type TypingTest } from "./types";

type RuleInput = Pick<
  TypingTest,
  | "durationSeconds"
  | "keyboardLayout"
  | "language"
  | "allowBackspace"
  | "targetWpm"
  | "passAccuracy"
>;

/** Plain-language rules for a test, shown on the detail and test pages. */
export function typingRules(test: RuleInput): string[] {
  return [
    `Type as much of the passage as you can in ${formatDuration(test.durationSeconds)}. The timer starts with your first key.`,
    isConvertedLayout(test.keyboardLayout)
      ? `Keyboard: ${LAYOUT_LABELS[test.keyboardLayout]} — the page converts your keys, so leave your computer on English (US) input.`
      : test.keyboardLayout === "own"
        ? `Keyboard: use your own ${LANGUAGE_LABELS[test.language]} keyboard or input tool (computer or phone).`
        : "Keyboard: standard English (QWERTY).",
    test.allowBackspace ? "Backspace is allowed." : "Backspace is disabled, as in the real exam.",
    "Copy and paste are disabled.",
    `To pass: at least ${test.targetWpm} net words per minute with ${test.passAccuracy}% accuracy.`,
    `Type for at least ${test.durationSeconds < 60 ? formatDuration(test.durationSeconds) : "1 minute"} for your result to count.`,
    "Wrong, skipped or extra words are full mistakes. Half mistakes: case or punctuation slips, spacing errors (two words joined or one word split), two words swapped, a word typed twice.",
  ];
}
