// Search on the admin CMS list: a section matches when the query appears in its
// label, description, field labels, built-in text or saved text.
import type { SectionDef } from "./types";

function strings(value: unknown, out: string[]) {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
}

export function sectionMatches(def: SectionDef, saved: unknown, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const out: string[] = [def.label, def.description ?? ""];
  for (const field of Object.values(def.fields)) {
    out.push(field.label);
    if (field.type === "list") {
      out.push(field.itemLabel);
      Object.values(field.itemFields).forEach((f) => out.push(f.label));
    }
    strings(field.default, out);
  }
  strings(saved, out);
  return out.some((s) => s.toLowerCase().includes(q));
}
