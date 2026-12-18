// Sections shown on every page (or as the whole page), prefetched by the root
// route's loader. Kept apart from registry.ts so the root bundle doesn't carry
// every page's text.
import type { SectionDef } from "../types";
import { ANNOUNCEMENT_SECTIONS } from "./announcement";
import { LAYOUT_SECTIONS } from "./layout";
import { SYSTEM_SECTIONS } from "./system";

export const GLOBAL_SECTIONS: SectionDef[] = [
  ...LAYOUT_SECTIONS,
  ...ANNOUNCEMENT_SECTIONS,
  ...SYSTEM_SECTIONS,
];
