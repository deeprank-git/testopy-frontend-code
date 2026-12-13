// Types, labels and display helpers for typing tests. Mirrors the backend
// models (testopy-backend-code/models/TypingTest.js, TypingAttempt.js).

import type { Language, Layout } from "./engine";

export type { Language, Layout } from "./engine";

export const LANGUAGES: Language[] = ["en", "hi", "bn"];

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  hi: "हिन्दी",
  bn: "বাংলা",
};
/** Big glyph for placeholder tiles. */
export const LANGUAGE_GLYPHS: Record<Language, string> = { en: "A", hi: "अ", bn: "অ" };
/** BCP-47 tag for the lang attribute (fonts, line breaking, screen readers). */
export const LANGUAGE_TAGS: Record<Language, string> = { en: "en", hi: "hi", bn: "bn" };

export const LAYOUT_LABELS: Record<Layout, string> = {
  qwerty: "QWERTY",
  remington_gail: "Remington GAIL",
  inscript: "Inscript",
  own: "Own keyboard",
};

export const LAYOUTS_BY_LANGUAGE: Record<Language, Layout[]> = {
  en: ["qwerty"],
  hi: ["remington_gail", "inscript", "own"],
  bn: ["inscript", "own"],
};

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type TypingTest = {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  instructions?: string;
  category?: { _id: string; name: string } | null;
  examName?: string;
  difficulty: Difficulty;
  language: Language;
  keyboardLayout: Layout;
  passage?: string; // detail only
  wordCount: number;
  durationSeconds: number;
  targetWpm: number;
  passAccuracy: number;
  allowBackspace: boolean;
  thumbnail?: string;
  isFeatured?: boolean;
  isActive?: boolean;
  attemptCount: number;
  createdAt?: string;
};

export type ReviewStatus = "correct" | "minor" | "major" | "missing" | "extra";
export type ReviewWord = {
  expected: string;
  typed: string;
  status: ReviewStatus;
  /** Why a half mistake: SSC-style spacing error, swapped or repeated word. */
  note?: "spacing" | "transposed" | "repeated";
};

export type TypingResult = {
  typedWords: number;
  correctWords: number;
  minorMistakes: number;
  majorMistakes: number;
  accuracy: number;
  grossWpm: number;
  netWpm: number;
  cpm: number;
  passed: boolean;
  /** Typed for at least a minute (or finished the passage); only then pass/leaderboard count. */
  qualified?: boolean;
};

export type TypingAttempt = TypingResult & {
  _id: string;
  test:
    | string
    | Pick<
        TypingTest,
        | "_id"
        | "title"
        | "slug"
        | "language"
        | "keyboardLayout"
        | "passage"
        | "targetWpm"
        | "passAccuracy"
        | "durationSeconds"
      >;
  user: string | null;
  status: "started" | "submitted";
  startedAt: string;
  submittedAt?: string | null;
  typedText?: string;
  elapsedSeconds: number;
  review?: ReviewWord[];
};

export type LeaderboardRow = {
  rank: number;
  userId: string;
  name: string;
  profilePicture?: string;
  /** Illustrated avatar id, resolved by the API. */
  avatar?: string;
  netWpm: number;
  accuracy: number;
  submittedAt: string;
};

export type PersonalBest = {
  netWpm: number;
  accuracy: number;
  attempts: number;
  test: { _id: string; title?: string; slug?: string; language?: Language };
};

export type TypingListResponse = { data: TypingTest[]; total: number; page: number; pages: number };

/** "10 min", "1 min 30 sec", "45 sec". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  if (!m) return `${rest} sec`;
  return rest ? `${m} min ${rest} sec` : `${m} min`;
}

/** Countdown clock: "09:05". */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export const isLanguage = (v: unknown): v is Language => v === "en" || v === "hi" || v === "bn";

/** Search params for /typing. */
export type TypingSearch = { language?: Language; q?: string };
export function parseTypingSearch(search: Record<string, unknown>): TypingSearch {
  const out: TypingSearch = {};
  if (isLanguage(search.language)) out.language = search.language;
  if (typeof search.q === "string" && search.q.trim()) out.q = search.q.trim().slice(0, 100);
  return out;
}

export const testOf = (a: TypingAttempt) => (typeof a.test === "object" ? a.test : null);
