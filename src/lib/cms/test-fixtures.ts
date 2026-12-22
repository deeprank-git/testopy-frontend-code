// Shared section definition for the CMS helper tests (resolve, form).
import { defineSection } from "./types";

export const testDef = defineSection({
  key: "test.section",
  label: "Test",
  page: "home",
  fields: {
    title: { type: "text", label: "Title", default: "Default title" },
    show: { type: "bool", label: "Show", default: true },
    items: {
      type: "list",
      label: "Items",
      itemLabel: "Item",
      itemFields: { q: { type: "text", label: "Q", default: "" } },
      default: [{ q: "Default Q" }],
    },
    tiles: {
      type: "list",
      label: "Tiles",
      itemLabel: "Tile",
      fixed: true,
      itemFields: { title: { type: "text", label: "Title", default: "" } },
      default: [{ title: "T0" }, { title: "T1" }, { title: "T2" }],
    },
  },
});

export const selectDef = defineSection({
  key: "test.select",
  label: "Select test",
  page: "home",
  fields: {
    tone: {
      type: "select",
      label: "Tone",
      options: [
        { value: "info", label: "Info" },
        { value: "warning", label: "Warning" },
      ],
      default: "info",
    },
  },
});
