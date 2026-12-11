import { useCallback, useRef, useState } from "react";
import type React from "react";
import {
  EMPTY_STATE,
  applyKey,
  isConvertedLayout,
  type EngineState,
  type Language,
  type Layout,
} from "@/lib/typing/engine";

type Options = {
  layout: Layout;
  language: Language;
  allowBackspace: boolean;
  disabled?: boolean;
  /** Called once, on the first character typed (starts the timer). */
  onFirstInput?: () => void;
};

/**
 * Owns the typed text for the test textarea.
 * - Remington GAIL / Inscript: key presses are converted by applyKey (the OS
 *   layout doesn't matter); the textarea is fully controlled.
 * - QWERTY / own keyboard: native typing (so phone keyboards and IMEs work);
 *   only Backspace is policed.
 * All layouts: no paste/drop/cut, caret pinned to the end.
 */
export function useTypingEngine({
  layout,
  language,
  allowBackspace,
  disabled,
  onFirstInput,
}: Options) {
  const [state, setStateRaw] = useState<EngineState>(EMPTY_STATE);
  const stateRef = useRef(state);
  const started = useRef(false);
  const converted = isConvertedLayout(layout);

  const setState = (next: EngineState) => {
    stateRef.current = next;
    setStateRaw(next);
    if (!started.current && next.text.trim()) {
      started.current = true;
      onFirstInput?.();
    }
  };

  const reset = useCallback(() => {
    stateRef.current = EMPTY_STATE;
    started.current = false;
    setStateRaw(EMPTY_STATE);
  }, []);

  const block = (e: React.SyntheticEvent) => e.preventDefault();

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (disabled) {
      if (e.key !== "Tab") e.preventDefault();
      return;
    }
    if (e.nativeEvent.isComposing) return;
    if (converted) {
      const next = applyKey(
        stateRef.current,
        layout,
        language,
        {
          code: e.code,
          key: e.key,
          shift: e.shiftKey,
          ctrl: e.ctrlKey,
          alt: e.altKey,
          meta: e.metaKey,
          altGr: e.getModifierState("AltGraph"),
        },
        allowBackspace,
      );
      if (next === null) {
        // Undo/redo/cut shortcuts would bypass the converter.
        if ((e.ctrlKey || e.metaKey) && ["z", "y", "x", "v"].includes(e.key.toLowerCase()))
          e.preventDefault();
        if (e.key === "Delete") e.preventDefault();
        return;
      }
      e.preventDefault();
      if (next !== stateRef.current) setState(next);
      return;
    }
    if (!allowBackspace && (e.key === "Backspace" || e.key === "Delete")) e.preventDefault();
    if ((e.ctrlKey || e.metaKey) && ["z", "y"].includes(e.key.toLowerCase())) e.preventDefault();
  };

  const onChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (converted || disabled) return; // controlled by onKeyDown
    const value = e.target.value;
    const prev = stateRef.current.text;
    // Phones may not report Backspace on keydown: refuse pure deletions.
    if (!allowBackspace && value.length < prev.length && prev.startsWith(value)) {
      e.target.value = prev;
      return;
    }
    setState({ keys: [], text: value });
  };

  const onSelect = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const end = el.value.length;
    if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end);
  };

  return {
    text: state.text,
    reset,
    inputProps: {
      value: state.text,
      onKeyDown,
      onChange,
      onSelect,
      onPaste: block,
      onDrop: block,
      onCut: block,
      onContextMenu: block,
      readOnly: disabled,
      autoCorrect: "off",
      autoCapitalize: "off",
      autoComplete: "off",
      spellCheck: false,
    },
  };
}
