// The generated admin form for one CMS section, in field declaration order.
import type { FormItem, FormState } from "@/lib/cms/form";
import type { SectionDef } from "@/lib/cms/types";
import { FieldInput } from "./FieldInput";
import { ListEditor } from "./ListEditor";

export function SectionForm({
  def,
  form,
  onChange,
}: {
  def: SectionDef;
  form: FormState;
  onChange: (form: FormState) => void;
}) {
  const set = (name: string, value: FormState[string]) => onChange({ ...form, [name]: value });
  return (
    <div className="space-y-5">
      {Object.entries(def.fields).map(([name, field]) => {
        const id = `cms-${def.key}-${name}`.replace(/\./g, "-");
        return field.type === "list" ? (
          <ListEditor
            key={name}
            id={id}
            field={field}
            value={(form[name] as FormItem[] | undefined) ?? []}
            onChange={(v) => set(name, v)}
          />
        ) : (
          <FieldInput
            key={name}
            id={id}
            field={field}
            value={(form[name] as string | boolean | undefined) ?? ""}
            onChange={(v) => set(name, v)}
          />
        );
      })}
    </div>
  );
}
