// Saved CMS data merged over a section's built-in defaults. The public site
// renders the result, so it must never throw and never leave a field blank.
import type { Field, ScalarField, SectionContent, SectionDef } from "./types";

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

function scalar(field: ScalarField, value: unknown): string | boolean {
  if (field.type === "bool") return typeof value === "boolean" ? value : field.default;
  if (field.type === "select")
    return typeof value === "string" && field.options.some((o) => o.value === value)
      ? value
      : field.default;
  return typeof value === "string" && value.trim() ? value : field.default;
}

type ResolvedItem = Record<string, string | boolean | number>;

function list(field: Extract<Field, { type: "list" }>, value: unknown): ResolvedItem[] {
  const saved = Array.isArray(value) ? value : null;
  // Fixed lists: exactly one entry per default item (slot i = default i), so a
  // view can pair item.slot with its link / icon whatever the admin hid.
  const source: unknown[] = field.fixed
    ? field.default.map((d, i) => (saved && isObj(saved[i]) ? saved[i] : d))
    : (saved ?? field.default);
  const out: ResolvedItem[] = [];
  source.forEach((raw, slot) => {
    // Slots are counted BEFORE dropping junk and hidden items.
    if (!isObj(raw) || raw.hidden === true) return;
    // A fixed slot has built-in text of its own (default item `slot`): an
    // empty field falls back to it. An ordinary list's rows have none, so an
    // empty field there is just empty.
    const slotDefault = field.fixed ? field.default[slot] : undefined;
    const item: ResolvedItem = { slot };
    for (const [name, f] of Object.entries(field.itemFields)) {
      const v = raw[name];
      const fallback = slotDefault?.[name] ?? f.default;
      if (f.type === "bool") item[name] = typeof v === "boolean" ? v : fallback;
      else if (typeof v === "string" && (v.trim() || !slotDefault)) item[name] = v;
      else item[name] = typeof fallback === "string" ? fallback : f.default;
    }
    out.push(item);
  });
  return out;
}

/** Saved section data merged over the defaults, field by field. Never throws. */
export function resolveSection<S extends SectionDef>(def: S, saved: unknown): SectionContent<S> {
  const data = isObj(saved) ? saved : {};
  const out: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(def.fields)) {
    out[name] = field.type === "list" ? list(field, data[name]) : scalar(field, data[name]);
  }
  return out as SectionContent<S>;
}
