// CMS section definitions. A section's `fields` object keeps declaration order,
// which is the order the admin form shows them in. Rules (checked by
// registry.test.ts): every field has a default; a richText field's name ends
// in "Html" (the backend sanitizes those); keys are dotted lowercase.

export type CmsPage =
  | "home"
  | "about"
  | "contact"
  | "listings"
  | "auth"
  | "layout"
  | "announcement"
  | "system"
  | "legal"
  | "seo"
  | "emails";

type Base = { label: string; help?: string; maxLength?: number };
export type TextField = Base & {
  type: "text" | "longText" | "url" | "image" | "date";
  default: string;
};
export type RichTextField = Base & { type: "richText"; default: string };
export type BoolField = Base & { type: "bool"; default: boolean };
/** One of a fixed set of values (shown as a dropdown); `default` must be one of them. */
export type SelectField = Base & {
  type: "select";
  options: { value: string; label: string }[];
  default: string;
};
export type ScalarField = TextField | RichTextField | BoolField | SelectField;
export type ListField = Base & {
  type: "list";
  itemLabel: string;
  /** Don't declare `hidden` here: every list item has a built-in Hide toggle. */
  itemFields: Record<string, ScalarField>;
  default: ListItem[];
  maxItems?: number;
  /**
   * Fixed slots: one item per default item, each paired in code with a link /
   * icon by its slot. Items can be edited and hidden but not added, removed or
   * reordered.
   */
  fixed?: boolean;
};
export type Field = ScalarField | ListField;
/** A stored list item: its fields plus the optional built-in `hidden` flag. */
export type ListItem = Record<string, string | boolean>;

export type SectionDef<F extends Record<string, Field> = Record<string, Field>> = {
  key: string;
  label: string;
  page: CmsPage;
  description?: string;
  fields: F;
};

type ScalarValue<F> = F extends BoolField ? boolean : string;
/**
 * A visible (not hidden) list item. `slot` is its position in the stored list
 * BEFORE hidden items were removed, which is what views use to pair a fixed
 * item with its link / icon (`RESOURCES[item.slot]`), never the array index.
 */
type ItemValue<I extends Record<string, ScalarField>> = { [K in keyof I]: ScalarValue<I[K]> } & {
  slot: number;
};
export type FieldValue<F> = F extends ListField ? ItemValue<F["itemFields"]>[] : ScalarValue<F>;
export type SectionContent<S extends SectionDef> = {
  [K in keyof S["fields"]]: FieldValue<S["fields"][K]>;
};

export const defineSection = <F extends Record<string, Field>>(def: SectionDef<F>) => def;
