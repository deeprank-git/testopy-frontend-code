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
    const item: ResolvedItem = { slot };
    for (const [name, f] of Object.entries(field.itemFields)) {
      // Inside a list item, an empty field is empty (there is no per-item default).
      const v = raw[name];
      item[name] =
        f.type === "bool"
          ? typeof v === "boolean"
            ? v
            : f.default
          : typeof v === "string"
            ? v
            : f.default;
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
