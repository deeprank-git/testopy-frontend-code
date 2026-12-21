// Pure rules behind the admin CMS editor: what the form shows (toForm), what a
// Save sends (fromForm: only what differs from the built-in defaults), and
// when the form has unsaved changes (isDirty).
//
// - Scalars show the saved value, or "" so the default appears as a
//   placeholder. Bools show the saved value or the default.
// - Lists show the saved list, or a copy of the default items so admins edit
//   real rows. Every item has the built-in `hidden` flag and a client-only
//   `_id` (dnd-kit key) that is never saved.
// - Fixed lists always have exactly one row per default item, using the same
//   slot rule as resolveSection.
import type { ListField, ListItem, SectionDef } from "./types";

export type FormItem = ListItem & { _id: string; hidden: boolean };
export type FormValue = string | boolean | FormItem[];
export type FormState = Record<string, FormValue>;

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

/**
 * A fixed slot's row with empty text fields filled from that slot's built-in
 * item (as resolveSection shows it), so clearing one means "use the default".
 */
function withSlotDefaults(field: ListField, raw: Record<string, unknown>, slot: number) {
  const d = field.default[slot];
  if (!field.fixed || !d) return raw;
  const out: Record<string, unknown> = { ...raw };
  for (const [name, f] of Object.entries(field.itemFields)) {
    const v = raw[name];
    if (f.type === "bool") {
      if (typeof v !== "boolean" && typeof d[name] === "boolean") out[name] = d[name];
    } else if (!(typeof v === "string" && v.trim()) && typeof d[name] === "string") {
      out[name] = d[name];
    }
  }
  return out;
}

function toFormItem(field: ListField, raw: Record<string, unknown>): FormItem {
  const item: FormItem = { _id: newId(), hidden: raw.hidden === true };
  for (const [name, f] of Object.entries(field.itemFields)) {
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
  return item;
}

/** A blank row for "Add item" (item fields at their defaults, usually empty). */
export const newFormItem = (field: ListField): FormItem => toFormItem(field, {});

/** One list's rows for the form. */
export function listToForm(field: ListField, value: unknown): FormItem[] {
  const saved = Array.isArray(value) ? value : null;
  if (field.fixed) {
    return field.default.map((d, i) =>
      toFormItem(field, withSlotDefaults(field, saved && isObj(saved[i]) ? saved[i] : d, i)),
    );
  }
  const source: unknown[] = saved ?? field.default;
  return source.filter(isObj).map((raw) => toFormItem(field, raw));
}

export function toForm(def: SectionDef, saved: unknown): FormState {
  const data = isObj(saved) ? saved : {};
  const form: FormState = {};
  for (const [name, field] of Object.entries(def.fields)) {
    const v = data[name];
    if (field.type === "list") form[name] = listToForm(field, v);
    else if (field.type === "bool") form[name] = typeof v === "boolean" ? v : field.default;
    // A select always shows an option: the saved one, else the default.
    else if (field.type === "select")
      form[name] =
        typeof v === "string" && field.options.some((o) => o.value === v) ? v : field.default;
    else form[name] = typeof v === "string" ? v : "";
  }
  return form;
}

/** An item as it is stored: declared fields (empty strings dropped) plus hidden:true. */
function storedItem(field: ListField, item: Record<string, unknown>): ListItem {
  const out: ListItem = {};
  for (const [name, f] of Object.entries(field.itemFields)) {
    const v = item[name];
    if (f.type === "bool") {
      if (typeof v === "boolean") out[name] = v;
    } else if (typeof v === "string" && v.trim()) {
      out[name] = v;
    }
  }
  if (item.hidden === true) out.hidden = true;
  return out;
}

export function fromForm(def: SectionDef, form: FormState): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(def.fields)) {
    const v = form[name];
    if (field.type === "list") {
      const items = (Array.isArray(v) ? v : []).map((item, slot) =>
        storedItem(field, withSlotDefaults(field, item, slot)),
      );
      const defaults = field.default.map((d) => storedItem(field, d));
      if (JSON.stringify(items) !== JSON.stringify(defaults)) out[name] = items;
    } else if (field.type === "bool" || field.type === "select") {
      if (v !== field.default && (typeof v === "boolean" || (typeof v === "string" && v)))
        out[name] = v;
    } else if (typeof v === "string" && v.trim()) {
      out[name] = v;
    }
  }
  return out;
}

export function isDirty(def: SectionDef, a: FormState, b: FormState): boolean {
  return JSON.stringify(fromForm(def, a)) !== JSON.stringify(fromForm(def, b));
}
