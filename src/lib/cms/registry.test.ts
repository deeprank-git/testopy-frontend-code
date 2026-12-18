import { describe, expect, it } from "vitest";
import { CMS_TABS, SECTIONS } from "./registry";
import type { Field } from "./types";

const KEY_RE = /^[a-z][a-zA-Z0-9]*(\.[a-z][a-zA-Z0-9]*)*$/;
// Every field, including each list's item fields, as [name, field].
const all = (fields: Record<string, Field>): [string, Field][] =>
  Object.entries(fields).flatMap(([n, f]): [string, Field][] =>
    f.type === "list" ? [[n, f], ...Object.entries(f.itemFields)] : [[n, f]],
  );

describe("cms registry", () => {
  it("keys are unique and well-formed", () => {
    const keys = SECTIONS.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    keys.forEach((k) => expect(k).toMatch(KEY_RE));
  });
  it("every section belongs to a tab", () => {
    const tabs = new Set(CMS_TABS.map((t) => t.id));
    for (const s of SECTIONS) expect([s.key, tabs.has(s.page)]).toEqual([s.key, true]);
  });
  it("richText fields, and only those, end in Html", () => {
    for (const s of SECTIONS)
      for (const [name, f] of all(s.fields))
        expect([s.key, name, f.type === "richText"]).toEqual([s.key, name, name.endsWith("Html")]);
  });
  it("every field has a usable default", () => {
    for (const s of SECTIONS)
      for (const [name, f] of Object.entries(s.fields)) {
        if (f.type === "list") expect(Array.isArray(f.default)).toBe(true);
        else if (f.type === "bool") expect(typeof f.default).toBe("boolean");
        else expect([s.key, name, typeof f.default]).toEqual([s.key, name, "string"]);
      }
  });
  it("defaults respect maxLength", () => {
    for (const s of SECTIONS)
      for (const [, f] of all(s.fields))
        if (f.maxLength && typeof f.default === "string")
          expect(f.default.length).toBeLessThanOrEqual(f.maxLength);
  });
  it("url/image fields, and only those, have link-style names (the backend link-checks by name)", () => {
    // Same regex as LINK_FIELD_RE in the backend's utils/contentData.js.
    const LINK_NAME = /(^|[a-z])(href|url|image|photo|avatar|src)$/i;
    for (const s of SECTIONS)
      for (const [name, f] of all(s.fields)) {
        const isLink = f.type === "url" || f.type === "image";
        expect([s.key, name, isLink]).toEqual([s.key, name, LINK_NAME.test(name)]);
      }
  });
  it("select fields default to one of their options", () => {
    for (const s of SECTIONS)
      for (const [name, f] of all(s.fields))
        if (f.type === "select")
          expect([s.key, name, f.options.some((o) => o.value === f.default)]).toEqual([
            s.key,
            name,
            true,
          ]);
  });
  it("lists don't declare `hidden` (it is built in) and fixed lists have slots", () => {
    for (const s of SECTIONS)
      for (const f of Object.values(s.fields)) {
        if (f.type !== "list") continue;
        expect([s.key, "hidden" in f.itemFields]).toEqual([s.key, false]);
        if (f.fixed) expect(f.default.length).toBeGreaterThan(0);
      }
  });
});
