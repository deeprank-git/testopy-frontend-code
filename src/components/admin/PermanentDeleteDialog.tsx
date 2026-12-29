import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { apiError } from "@/lib/admin/ui-helpers";

type Attempts = { total: number; students: number };

/** The attempts in a 409 that the admin may choose to delete as well. */
const attemptsIn = (e: unknown) =>
  (e as { response?: { data?: { attempts?: Attempts } } })?.response?.data?.attempts;

/**
 * Confirms and runs a permanent delete, for items that can also be archived.
 * The API refuses (409) when students have attempted the content; its message
 * says why, so it is shown as is. For a single test it also counts the
 * attempts, and a second question offers to delete those too.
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
  remove: (id: string, deleteAttempts?: number) => Promise<unknown>;
}) {
  const qc = useQueryClient();
  const [attempted, setAttempted] = useState<(Attempts & { id: string }) | null>(null);
  const mutation = useMutation({
    mutationFn: ({ id, deleteAttempts }: { id: string; deleteAttempts?: number }) =>
      remove(id, deleteAttempts),
    onSuccess: () => toast.success(`${what} permanently deleted`),
    onError: (e, { id }) => {
      const attempts = attemptsIn(e);
      if (attempts) setAttempted({ id, ...attempts });
      else toast.error(apiError(e, `Could not delete ${what.toLowerCase()}`));
    },
    onSettled: () => {
      // Counts and lists at every level of the Exams pages can change.
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["exam-alerts"] });
      qc.invalidateQueries({ queryKey: ["ad-current-affairs"] });
      onClose();
    },
  });
  return (
    <>
      <ConfirmDeleteDialog
        open={!!target}
        onOpenChange={(open) => !open && onClose()}
        description={description}
        confirmLabel="Delete permanently"
        isPending={mutation.isPending}
        onConfirm={() => target && mutation.mutate({ id: target._id })}
      />
      <ConfirmDeleteDialog
        open={!!attempted}
        onOpenChange={(open) => !open && setAttempted(null)}
        description={
          `This ${what.toLowerCase()} has ${attempted?.total} attempt(s), ` +
          `${attempted?.students || "none"} of them by students. Delete it together with all these ` +
          "results? They can't be recovered. To keep them, cancel and archive it instead."
        }
        confirmLabel="Yes, delete with results"
        isPending={mutation.isPending}
        onConfirm={() =>
          attempted && mutation.mutate({ id: attempted.id, deleteAttempts: attempted.total })
        }
      />
    </>
  );
}
