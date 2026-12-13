// Banner photos for homepage test cards.
//
// Neither tests nor categories carry an image in the database (typing tests
// have an optional `thumbnail`, which always wins when an admin uploads one),
// so cards fall back to a small library of CC0 photos in
// public/images/cards — see CREDITS.md there for sources and licences.
// Each exam category has its own set, and a row never repeats a photo while
// its set still has an unused one.

import type { Language } from "@/lib/typing/types";

export type CardImage = { src: string; srcSet: string; alt: string };

type Pool = { prefix: string; alts: string[] };

const EXAM_POOLS = {
  general: {
    prefix: "exam",
    alts: [
      "Rows of empty desks laid out in an examination hall",
      "Open notebook with a pen beside a coffee mug",
      "Squared notebook with reading glasses and pencils",
      "Open book next to a cup of coffee",
    ],
  },
  banking: {
    prefix: "banking",
    alts: [
      "Calculator and pen on a sheet of financial figures",
      "Desk calculator on squared paper",
      "Calculator on a dark desk",
      "Close-up of a desk calculator keypad",
    ],
  },
  civil: {
    prefix: "civil",
    alts: [
      "India Gate, New Delhi, at dusk",
      "India Gate, New Delhi, by day",
      "Reader studying a book at a desk",
    ],
  },
  railway: {
    prefix: "railway",
    alts: [
      "Indian Railways passenger coaches on the track",
      "Railway platform beside a blue passenger train",
      "Locomotive crossing a steel truss railway bridge, Vijayawada",
    ],
  },
} satisfies Record<string, Pool>;

export type ExamImageGroup = keyof typeof EXAM_POOLS;

const TYPING_POOLS: Record<Language, Pool> = {
  en: {
    prefix: "typing-en",
    alts: [
      "Hands typing on a laptop keyboard",
      "Fingers on a laptop keyboard, close up",
      "Typing on a laptop at a workstation",
    ],
  },
  hi: {
    prefix: "typing-hi",
    alts: [
      "Backlit computer keyboard, close up",
      "Hand typing on a dark laptop keyboard",
      "Workstation with keyboard, mouse and notebook",
    ],
  },
  bn: {
    prefix: "typing-bn",
    alts: [
      "Desk with keyboard, notebook and monitor, seen from above",
      "Typing on a laptop beside a cup of coffee",
      "White computer keyboard keys, close up",
    ],
  },
};

/**
 * Which photo set fits an exam. The category decides first, since exam names
 * mislead ("IBPS RRB PO" is a banking exam, not a railway one); the exam
 * name is only a hint when the category is generic.
 */
export function examImageGroup(categoryName = "", examName = ""): ExamImageGroup {
  const cat = categoryName.toLowerCase();
  if (/bank|insurance|ibps|sbi|rbi|nabard/.test(cat)) return "banking";
  if (/railway|rrb|rail/.test(cat)) return "railway";
  if (/civil service|upsc|ias|state psc|wbpsc|psc/.test(cat)) return "civil";
  if (/ssc|police|defence|teaching|nursing|engineering/.test(cat)) return "general";
  const name = examName.toLowerCase();
  if (/\b(ibps|sbi|rbi|nabard|lic|bank)/.test(name)) return "banking";
  if (/\b(rrb ntpc|rrb group|rrb je|rrb alp|railway)/.test(name)) return "railway";
  if (/\b(upsc|ias|civil services|psc)\b/.test(name)) return "civil";
  return "general";
}

function image(pool: Pool, i: number): CardImage {
  const base = `/images/cards/${pool.prefix}-${i + 1}`;
  return {
    src: `${base}-960.webp`,
    srcSet: `${base}-480.webp 480w, ${base}-960.webp 960w`,
    alt: pool.alts[i],
  };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Assign a photo to each item of a row. The starting photo is stable per item
 * (hash of its id), and later items skip photos already used in the row while
 * their pool still has unused ones.
 */
function assign<T>(items: T[], idOf: (t: T) => string, poolOf: (t: T) => Pool) {
  const used = new Map<string, Set<number>>();
  const out = new Map<string, CardImage>();
  for (const item of items) {
    const pool = poolOf(item);
    const taken = used.get(pool.prefix) ?? new Set<number>();
    const n = pool.alts.length;
    let i = hash(idOf(item)) % n;
    for (let step = 0; step < n && taken.has(i); step++) i = (i + 1) % n;
    taken.add(i);
    used.set(pool.prefix, taken);
    out.set(idOf(item), image(pool, i));
  }
  return out;
}

export function assignExamImages<T extends { _id: string }>(
  tests: T[],
  groupOf: (t: T) => ExamImageGroup,
) {
  return assign(
    tests,
    (t) => t._id,
    (t) => EXAM_POOLS[groupOf(t)],
  );
}

export function assignTypingImages<T extends { _id: string; language: Language }>(tests: T[]) {
  return assign(
    tests,
    (t) => t._id,
    (t) => TYPING_POOLS[t.language] ?? TYPING_POOLS.en,
  );
}

/** Sizes hint for a card in the homepage rows (1 / 2 / 4 columns). */
export const CARD_IMAGE_SIZES = "(min-width: 1024px) 300px, (min-width: 640px) 45vw, 92vw";
