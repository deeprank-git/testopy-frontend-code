import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { GripVertical } from "lucide-react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { TableCell, TableRow } from "@/components/ui/table";
import { apiError } from "@/lib/admin/ui-helpers";
import { reorderById } from "@/lib/admin/reorder";
import { cn } from "@/lib/utils";

// Drag-to-reorder shared by the Exams pages: categories, test series and tests.

/** Drag-end handler that shows the new order at once and saves it. */
export function useReorder<T extends { _id: string }>({
  queryKey,
  items,
  visibleIds,
  save,
}: {
  /** The list query holding `items`. */
  queryKey: QueryKey;
  /** The full list, including items the current view hides. */
  items: T[];
  visibleIds: string[];
  save: (ids: string[]) => Promise<unknown>;
}) {
  const qc = useQueryClient();
  const reorder = useMutation({
    mutationFn: save,
    onError: (e) => toast.error(apiError(e, "Could not save the new order")),
    onSettled: () => qc.invalidateQueries({ queryKey }),
  });
  return ({ active, over }: DragEndEvent) => {
    if (!over) return;
    const next = reorderById(items, visibleIds, String(active.id), String(over.id));
    if (!next) return;
    // Optimistic: show the new order now; onSettled refetches (and so reverts on error).
    qc.setQueryData(queryKey, (old: unknown) =>
      old && typeof old === "object" && !Array.isArray(old) ? { ...old, data: next } : next,
    );
    reorder.mutate(next.map((item) => item._id));
  };
}

const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/** Wraps a card grid, or a whole table (`layout="rows"`), whose items can be dragged. */
export function SortableArea({
  ids,
  layout = "grid",
  onDragEnd,
  children,
}: {
  ids: string[];
  layout?: "grid" | "rows";
  onDragEnd: (event: DragEndEvent) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const rows = layout === "rows";
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={rows ? [verticalOnly] : undefined}
      onDragEnd={onDragEnd}
    >
      <SortableContext
        items={ids}
        strategy={rows ? verticalListSortingStrategy : rectSortingStrategy}
      >
        {children}
      </SortableContext>
    </DndContext>
  );
}

type SortableItemProps = {
  id: string;
  title: string;
  enabled: boolean;
};

function useSortableItem({ id, title, enabled }: SortableItemProps) {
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
      aria-label={`Reorder ${title}`}
      className="flex size-8 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
    >
      <GripVertical className="size-4" />
    </button>
  ) : null;

  return { setNodeRef, transform, transition, isDragging, handle };
}

/** Wraps a card so it can be dragged by its grip handle (the card link stays clickable). */
export function SortableCard({
  children,
  ...item
}: SortableItemProps & { children: (dragHandle: ReactNode) => ReactNode }) {
  const { setNodeRef, transform, transition, isDragging, handle } = useSortableItem(item);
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

/** A clickable table row; when `enabled` it starts with an extra cell holding the grip handle. */
export function SortableRow({
  children,
  onClick,
  ...item
}: SortableItemProps & { children: ReactNode; onClick?: () => void }) {
  const { setNodeRef, transform, transition, isDragging, handle } = useSortableItem(item);
  return (
    <TableRow
      ref={setNodeRef}
      // Translate, not Transform: rows of different heights must not be stretched.
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("cursor-pointer", isDragging && "relative z-10 bg-card opacity-80")}
      onClick={onClick}
    >
      {handle && (
        <TableCell className="w-10" onClick={(e) => e.stopPropagation()}>
          {handle}
        </TableCell>
      )}
      {children}
    </TableRow>
  );
}
