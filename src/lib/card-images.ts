// Banner photos for homepage test cards.
//
// Neither tests nor categories carry an image in the database (typing tests
// have an optional `thumbnail`, which always wins when an admin uploads one),
// so cards fall back to a small library of CC0 photos in
// public/images/cards — see CREDITS.md there for sources and licences.
// Each exam category has its own set, and a row never repeats a photo while
// its set still has an unused one.
//
// Admins can replace, re-describe or hide any of these photos in CMS → Home
// "Card images" (home.cardImages): one slot per photo, in CARD_IMAGE_SLOTS
// order. The routes pass that list through cardImageSet().

import type { Language } from "@/lib/typing/types";

/** `srcSet` only for the built-in photos (an uploaded one has one size). */
export type CardImage = { src: string; srcSet?: string; alt: string };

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

// Every pool in slot order: exam sets, then typing sets.
const ALL_POOLS: Pool[] = [...Object.values(EXAM_POOLS), ...Object.values(TYPING_POOLS)];

/** Every built-in photo, in the order of the CMS "Card images" list. */
export const CARD_IMAGE_SLOTS = ALL_POOLS.flatMap((pool) =>
  pool.alts.map((_, index) => ({ prefix: pool.prefix, index, image: image(pool, index) })),
);

/** The photos in use (visible), by pool and index. */
export type CardImageSet = Map<string, CardImage>;
const slotKey = (prefix: string, index: number) => `${prefix}:${index}`;

/**
 * The CMS list (visible items, with their slot) as a CardImageSet. A slot
 * whose image is still the built-in one keeps its responsive sizes; `resolve`
 * turns a stored path into a URL (uploads live on the API's host).
 */
export function cardImageSet(
  items: { slot: number; image: string; alt: string }[],
  resolve: (url: string) => string = (u) => u,
): CardImageSet {
  const set: CardImageSet = new Map();
  for (const item of items) {
    const slot = CARD_IMAGE_SLOTS[item.slot];
    if (!slot) continue;
    const src = item.image.trim();
    const alt = item.alt.trim() || slot.image.alt;
    set.set(
      slotKey(slot.prefix, slot.index),
      !src || src === slot.image.src ? { ...slot.image, alt } : { src: resolve(src), alt },
    );
  }
  return set;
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
function assign<T>(items: T[], idOf: (t: T) => string, poolOf: (t: T) => Pool, set?: CardImageSet) {
  const used = new Map<string, Set<number>>();
  const out = new Map<string, CardImage>();
  for (const item of items) {
    const pool = poolOf(item);
    // The pool's photos in use; all of them if none is (or there is no set).
    const all = pool.alts.map((_, i) => i);
    const shown = set ? all.filter((i) => set.has(slotKey(pool.prefix, i))) : all;
    const choices = shown.length ? shown : all;
    const taken = used.get(pool.prefix) ?? new Set<number>();
    const n = choices.length;
    let c = hash(idOf(item)) % n;
    for (let step = 0; step < n && taken.has(choices[c]); step++) c = (c + 1) % n;
    const i = choices[c];
    taken.add(i);
    used.set(pool.prefix, taken);
    out.set(idOf(item), set?.get(slotKey(pool.prefix, i)) ?? image(pool, i));
  }
  return out;
}

/** `set`: the admin's photos (cardImageSet); without it, the built-in ones. */
export function assignExamImages<T extends { _id: string }>(
  tests: T[],
  groupOf: (t: T) => ExamImageGroup,
  set?: CardImageSet,
) {
  return assign(
    tests,
    (t) => t._id,
    (t) => EXAM_POOLS[groupOf(t)],
    set,
  );
}

export function assignTypingImages<T extends { _id: string; language: Language }>(
  tests: T[],
  set?: CardImageSet,
) {
  return assign(
    tests,
    (t) => t._id,
    (t) => TYPING_POOLS[t.language] ?? TYPING_POOLS.en,
    set,
  );
}

/** Sizes hint for a card in the homepage rows (1 / 2 / 4 columns). */
export const CARD_IMAGE_SIZES = "(min-width: 1024px) 300px, (min-width: 640px) 45vw, 92vw";
