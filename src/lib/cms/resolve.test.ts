import { describe, expect, it } from "vitest";
import { selectDef, testDef as def } from "./test-fixtures";
import { resolveSection } from "./resolve";

describe("resolveSection", () => {
  it("returns defaults when nothing is saved", () => {
    expect(resolveSection(def, undefined)).toEqual({
      title: "Default title",
      show: true,
      items: [{ q: "Default Q", slot: 0 }],
      tiles: [
        { title: "T0", slot: 0 },
        { title: "T1", slot: 1 },
        { title: "T2", slot: 2 },
      ],
    });
  });
  it("uses saved values field by field", () => {
    expect(resolveSection(def, { title: "Saved" }).title).toBe("Saved");
    expect(resolveSection(def, { title: "Saved" }).show).toBe(true);
  });
  it("falls back on empty or wrong-type values", () => {
    expect(resolveSection(def, { title: "  ", show: "yes" })).toMatchObject({
      title: "Default title",
      show: true,
    });
  });
  it("uses a saved list, filling item gaps and dropping hidden and junk items", () => {
    const out = resolveSection(def, { items: [{ q: "A" }, { q: "B", hidden: true }, "junk", {}] });
    expect(out.items).toEqual([
      { q: "A", slot: 0 },
      { q: "", slot: 3 },
    ]);
  });
  it("honours `hidden` even though no list declares it as a field", () => {
    expect(resolveSection(def, { items: [{ q: "A", hidden: true }] }).items).toEqual([]);
  });
  it("an explicitly empty saved list stays empty", () => {
    expect(resolveSection(def, { items: [] }).items).toEqual([]);
  });
  it("fixed lists keep each item on its slot when one is hidden", () => {
    const out = resolveSection(def, {
      tiles: [{ title: "A" }, { title: "B", hidden: true }, { title: "C" }],
    });
    expect(out.tiles).toEqual([
      { title: "A", slot: 0 },
      { title: "C", slot: 2 },
    ]);
  });
  it("a fixed list's empty or missing field falls back to that slot's built-in text", () => {
    const out = resolveSection(def, { tiles: [{ title: "  " }, {}, { title: "C" }] });
    expect(out.tiles.map((t) => t.title)).toEqual(["T0", "T1", "C"]);
  });

  it("an ordinary list's empty field stays empty (rows have no built-in text)", () => {
    expect(resolveSection(def, { items: [{ q: "" }] }).items).toEqual([{ q: "", slot: 0 }]);
  });

  it("fixed lists always have one slot per default item", () => {
    // Too short: missing slots use the default item. Too long: extras are ignored.
    expect(resolveSection(def, { tiles: [{ title: "A" }] }).tiles.map((t) => t.title)).toEqual([
      "A",
      "T1",
      "T2",
    ]);
    const long = Array.from({ length: 5 }, (_, i) => ({ title: `X${i}` }));
    expect(resolveSection(def, { tiles: long }).tiles).toHaveLength(3);
  });
  it("ignores non-object saved data", () => {
    expect(resolveSection(def, "nope").title).toBe("Default title");
  });
});

describe("resolveSection: select fields", () => {
  it("uses a saved option and falls back for anything not in the list", () => {
    expect(resolveSection(selectDef, { tone: "warning" }).tone).toBe("warning");
    expect(resolveSection(selectDef, { tone: "purple" }).tone).toBe("info");
    expect(resolveSection(selectDef, {}).tone).toBe("info");
  });
});
