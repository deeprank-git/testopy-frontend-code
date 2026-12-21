// A list field in the admin CMS editor. Every item has the built-in Hide
// switch. Normal lists can also be reordered (drag), added to and removed
// from; fixed lists (items paired with a link / icon in code by slot) can't,
// and each card is titled after its default item so the admin knows which
// tile or link it is.
import type { ReactNode } from "react";
import { GripVertical, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { listToForm, newFormItem, type FormItem } from "@/lib/cms/form";
import type { ListField, ScalarField } from "@/lib/cms/types";
import { FieldInput } from "./FieldInput";

/** The default item's first non-empty text, e.g. "Previous Papers". */
const slotTitle = (field: ListField, slot: number) => {
  const d = field.default[slot];
  const first = d && Object.values(d).find((v) => typeof v === "string" && v.trim());
  return typeof first === "string" ? first : `${field.itemLabel} ${slot + 1}`;
};

/**
 * In a fixed list, a field's default is its slot's built-in text (what the
 * site shows when it is left empty, see resolveSection), not the item
 * field's blank default.
 */
function slotField(field: ListField, name: string, slot: number): ScalarField {
  const f = field.itemFields[name];
  const d = field.fixed ? field.default[slot]?.[name] : undefined;
  if (f.type === "bool") return typeof d === "boolean" ? { ...f, default: d } : f;
  return typeof d === "string" ? { ...f, default: d } : f;
}

export function ListEditor({
  id,
  field,
  value,
  onChange,
}: {
  id: string;
  field: ListField;
  value: FormItem[];
  onChange: (items: FormItem[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const update = (i: number, patch: Partial<FormItem>) =>
    onChange(value.map((item, j) => (j === i ? ({ ...item, ...patch } as FormItem) : item)));
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = value.findIndex((i) => i._id === active.id);
    const to = value.findIndex((i) => i._id === over.id);
    if (from !== -1 && to !== -1) onChange(arrayMove(value, from, to));
  };
  const canAdd = !field.fixed && (field.maxItems === undefined || value.length < field.maxItems);

  const cards = value.map((item, i) => (
    <SortableCard key={item._id} id={item._id} enabled={!field.fixed}>
      {(handle) => (
        <div
          className={cn(
            "space-y-3 rounded-lg border border-border bg-card p-3",
            item.hidden && "opacity-60",
          )}
        >
          <div className="flex items-center gap-2">
            {handle}
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {field.fixed
                ? `${field.itemLabel}: ${slotTitle(field, i)}`
                : `${field.itemLabel} ${i + 1}`}
            </span>
            <Label htmlFor={`${id}-${item._id}-hidden`} className="text-xs text-muted-foreground">
              Hide
            </Label>
            <Switch
              id={`${id}-${item._id}-hidden`}
              checked={item.hidden}
              onCheckedChange={(hidden) => update(i, { hidden })}
            />
            {!field.fixed && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-destructive"
                aria-label={`Remove ${field.itemLabel} ${i + 1}`}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
              >
                <Trash2 className="size-3.5" />
              </Button>
            )}
          </div>
          {Object.entries(field.itemFields).map(([name, f]) => (
            <FieldInput
              key={name}
              id={`${id}-${item._id}-${name}`}
              field={slotField(field, name, i)}
              value={item[name] ?? (f.type === "bool" ? f.default : "")}
              onChange={(v) => update(i, { [name]: v })}
            />
          ))}
        </div>
      )}
    </SortableCard>
  ));

  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-medium">{field.label}</legend>
      {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
      {value.length === 0 && (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          No items. Nothing is shown for this list.
        </p>
      )}
      {field.fixed ? (
        cards
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={value.map((i) => i._id)} strategy={verticalListSortingStrategy}>
            {cards}
          </SortableContext>
        </DndContext>
      )}
      <div className="flex flex-wrap gap-2">
        {canAdd && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange([...value, newFormItem(field)])}
          >
            <Plus className="size-4" /> Add {field.itemLabel.toLowerCase()}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onChange(listToForm(field, undefined))}
        >
          <RotateCcw className="size-4" /> Restore default items
        </Button>
      </div>
    </fieldset>
  );
}

function SortableCard({
  id,
  enabled,
  children,
}: {
  id: string;
  enabled: boolean;
  children: (dragHandle: ReactNode) => ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: !enabled });

  const handle = enabled ? (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label="Drag to reorder"
      className="flex size-7 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
    >
      <GripVertical className="size-4" />
    </button>
  ) : null;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(isDragging && "relative z-10 opacity-80")}
    >
      {children(handle)}
    </div>
  );
}
