import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { apiError } from "@/lib/admin/ui-helpers";

/**
 * Confirms and runs a permanent delete, for items that can also be archived.
 * The API refuses (409) when students have attempted the content; its message
 * says why, so it is shown as is.
 */
export function PermanentDeleteDialog({
  target,
  onClose,
  what,
  description,
  remove,
}: {
  /** The item to delete; null keeps the dialog closed. */
  target: { _id: string } | null;
  onClose: () => void;
  /** For the messages, e.g. "Test". */
  what: string;
  description: string;
  remove: (id: string) => Promise<unknown>;
}) {
  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: remove,
    onSuccess: () => toast.success(`${what} permanently deleted`),
    onError: (e) => toast.error(apiError(e, `Could not delete ${what.toLowerCase()}`)),
    onSettled: () => {
      // Counts and lists at every level of the Exams pages can change.
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["exam-alerts"] });
      qc.invalidateQueries({ queryKey: ["ad-current-affairs"] });
      onClose();
    },
  });
  return (
    <ConfirmDeleteDialog
      open={!!target}
      onOpenChange={(open) => !open && onClose()}
      description={description}
      confirmLabel="Delete permanently"
      isPending={mutation.isPending}
      onConfirm={() => target && mutation.mutate(target._id)}
    />
  );
}
