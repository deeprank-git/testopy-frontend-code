import { TableRow, TableCell } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

interface LoadingRowsProps {
  colSpan: number;
  rows?: number;
}

export function LoadingRows({ colSpan, rows = 3 }: LoadingRowsProps) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRow key={i}>
          <TableCell colSpan={colSpan} className="h-16 py-4">
            <div className="flex items-center space-x-4">
              <Skeleton className="h-4 w-full" />
            </div>
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

/**
 * The message row a table shows when it has nothing to list: the load failed
 * (with a Retry button), a search matched nothing, or there is no data yet.
 */
export function TableMessageRow({
  colSpan,
  isError,
  onRetry,
  search,
  noun,
  emptyText,
}: {
  colSpan: number;
  isError?: boolean;
  onRetry?: () => void;
  /** The current search text, if any. */
  search?: string;
  /** Plural noun for the messages, e.g. "users". */
  noun: string;
  /** Shown when there is no data at all (default: "No {noun} yet."). */
  emptyText?: string;
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="py-10 text-center text-sm text-muted-foreground">
        {isError ? (
          <span className="inline-flex flex-wrap items-center justify-center gap-3">
            Couldn't load {noun}.
            {onRetry && (
              <Button size="sm" variant="outline" onClick={onRetry}>
                Retry
              </Button>
            )}
          </span>
        ) : search?.trim() ? (
          <>No {noun} match “{search.trim()}”.</>
        ) : (
          (emptyText ?? `No ${noun} yet.`)
        )}
      </TableCell>
    </TableRow>
  );
}
