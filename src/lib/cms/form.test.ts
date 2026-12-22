import { describe, expect, it } from "vitest";
import { selectDef, testDef as def } from "./test-fixtures";
import { fromForm, isDirty, toForm, type FormItem } from "./form";

const items = (v: unknown) => v as FormItem[];

describe("cms form", () => {
  it("unsaved scalars are empty, lists start as the defaults with a Hide flag", () => {
    const f = toForm(def, {});
    expect(f.title).toBe("");
    expect(f.show).toBe(true);
    expect(items(f.items).map(({ _id, ...i }) => i)).toEqual([{ q: "Default Q", hidden: false }]);
    expect(typeof items(f.items)[0]._id).toBe("string");
  });
  it("shows saved values", () => {
    const f = toForm(def, { title: "Saved", show: false, items: [{ q: "A", hidden: true }] });
    expect(f.title).toBe("Saved");
    expect(f.show).toBe(false);
    expect(items(f.items).map(({ _id, ...i }) => i)).toEqual([{ q: "A", hidden: true }]);
  });
  it("saving an untouched form saves nothing", () => {
    expect(fromForm(def, toForm(def, {}))).toEqual({});
  });
  it("saves only what changed", () => {
    const f = { ...toForm(def, {}), title: "New", show: false };
    expect(fromForm(def, f)).toEqual({ title: "New", show: false });
  });
  it("saves a changed list without _id or hidden:false", () => {
    const f = toForm(def, {});
    items(f.items).push({ _id: "x", q: "Added", hidden: false });
    expect(fromForm(def, f).items).toEqual([{ q: "Default Q" }, { q: "Added" }]);
  });
  it("hiding a default item saves the list with hidden:true", () => {
    const f = toForm(def, {});
    items(f.items)[0].hidden = true;
    expect(fromForm(def, f).items).toEqual([{ q: "Default Q", hidden: true }]);
  });
  it("an emptied normal list is saved as []", () => {
    expect(fromForm(def, { ...toForm(def, {}), items: [] }).items).toEqual([]);
  });
  it("a cleared fixed-list field shows (and saves as) that slot's built-in text", () => {
    const f = toForm(def, { tiles: [{}, { title: "B" }, { title: "" }] });
    expect(items(f.tiles).map((t) => t.title)).toEqual(["T0", "B", "T2"]);
    // Clearing a slot's text = back to its default, so nothing is saved for it.
    const cleared = {
      ...f,
      tiles: items(f.tiles).map((t, i) => (i === 1 ? { ...t, title: "" } : t)),
    };
    expect(fromForm(def, cleared).tiles).toBeUndefined();
  });

  it("fixed lists always have one row per default slot", () => {
    expect(items(toForm(def, { tiles: [{ title: "A" }] }).tiles).map((t) => t.title)).toEqual([
      "A",
      "T1",
      "T2",
    ]);
    expect(toForm(def, { tiles: new Array(9).fill({ title: "X" }) }).tiles).toHaveLength(3);
  });
  it("does not share default item objects with the registry", () => {
    const f = toForm(def, {});
    items(f.tiles)[0].title = "Changed";
    expect(def.fields.tiles.default[0].title).toBe("T0");
  });
  it("isDirty compares what would be saved", () => {
    const a = toForm(def, {});
    expect(isDirty(def, a, { ...a })).toBe(false);
    expect(isDirty(def, a, { ...a, title: "x" })).toBe(true);
    expect(isDirty(def, a, { ...a, title: "" })).toBe(false);
  });
});

describe("cms form: select fields", () => {
  it("shows the default option and saves only a change", () => {
    const f = toForm(selectDef, {});
    expect(f.tone).toBe("info");
    expect(fromForm(selectDef, f)).toEqual({});
    expect(fromForm(selectDef, { ...f, tone: "warning" })).toEqual({ tone: "warning" });
  });
});
