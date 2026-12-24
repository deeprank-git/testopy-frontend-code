import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DataCard, SearchInput } from "@/components/admin/DataCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { FilterChips } from "@/components/admin/FilterChips";
import { LoadingRows, TableMessageRow } from "@/components/admin/LoadingRows";
import { AdminPager } from "@/components/admin/AdminPager";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { StatusBadge, type Tone } from "@/components/admin/StatusBadge";
import { usePaginatedSearch } from "@/hooks/use-paginated-search";
import { unwrapList } from "@/lib/api-unwrap";
import { apiError } from "@/lib/admin/ui-helpers";
import { cn } from "@/lib/utils";
import * as contactService from "@/services/contactService";
import type { ContactMessage, ContactStatus } from "@/services/contactService";

export const Route = createFileRoute("/admin-dashboard/messages")({
  component: MessagesPage,
});

type StatusFilter = "all" | ContactStatus;
const STATUSES: ContactStatus[] = ["new", "read", "resolved"];
const STATUS_META: Record<ContactStatus, { label: string; tone: Tone }> = {
  new: { label: "New", tone: "warning" },
  read: { label: "Read", tone: "neutral" },
  resolved: { label: "Resolved", tone: "success" },
};

function MessagesPage() {
  useBreadcrumbs([{ label: "Messages" }]);
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const messagesQuery = useQuery({
    queryKey: ["ad-contact-messages", statusFilter],
    queryFn: () =>
      contactService.adminGetContactMessages(
        statusFilter === "all" ? undefined : { status: statusFilter },
      ),
  });
  const messages = unwrapList<ContactMessage>(messagesQuery.data);
  const searchable = messages.map((m) => ({
    ...m,
    _searchText: `${m.name} ${m.email} ${m.phone} ${m.subject ?? ""} ${m.message}`,
  }));
  const { search, setSearch, paginated, page, setPage, totalPages } = usePaginatedSearch(
    searchable,
    ["_searchText"],
  );

  const [viewing, setViewing] = useState<ContactMessage | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // The sidebar badge and Dashboard count new messages.
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["ad-contact-messages"] });
    qc.invalidateQueries({ queryKey: ["admin", "analytics-overview"] });
  };

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContactStatus }) =>
      contactService.adminUpdateContactMessage(id, status),
    onSuccess: refresh,
    onError: (err) => toast.error(apiError(err, "Could not update message")),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => contactService.adminDeleteContactMessage(id),
    onSuccess: () => {
      toast.success("Message deleted");
      setConfirmDelete(false);
      setViewing(null);
      refresh();
    },
    onError: (err) => toast.error(apiError(err, "Could not delete message")),
  });

  // Opening a new message marks it read.
  const open = (m: ContactMessage) => {
    setViewing(m);
    if (m.status === "new") statusMut.mutate({ id: m._id, status: "read" });
  };

  return (
    <div>
      <PageHeader title="Contact Messages" description="Messages sent from the Contact Us page." />

      <DataCard
        toolbar={
          <>
            <FilterChips<StatusFilter>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All" },
                ...STATUSES.map((s) => ({ value: s, label: STATUS_META[s].label })),
              ]}
            />
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search messages…"
              className="sm:w-72"
            />
          </>
        }
        footer={
          totalPages > 1 ? (
            <AdminPager page={page} totalPages={totalPages} onPageChange={setPage} />
          ) : undefined
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>From</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Message</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Received</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {messagesQuery.isLoading && <LoadingRows colSpan={6} />}
            {!messagesQuery.isLoading &&
              !messagesQuery.isError &&
              paginated.map((m) => {
                const meta = STATUS_META[m.status] ?? STATUS_META.new;
                return (
                  <TableRow key={m._id}>
                    <TableCell>
                      <div className={cn(m.status === "new" ? "font-semibold" : "font-medium")}>
                        {m.name}
                      </div>
                      <div className="text-xs text-muted-foreground">{m.email}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{m.phone || "-"}</TableCell>
                    <TableCell className="max-w-xs">
                      {m.subject && (
                        <div className="truncate text-xs font-medium text-primary">{m.subject}</div>
                      )}
                      <div className="truncate">{m.message}</div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {new Date(m.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => open(m)}>
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            {!messagesQuery.isLoading && (messagesQuery.isError || paginated.length === 0) && (
              <TableMessageRow
                colSpan={6}
                isError={messagesQuery.isError}
                onRetry={() => messagesQuery.refetch()}
                search={search}
                noun="messages"
              />
            )}
          </TableBody>
        </Table>
      </DataCard>

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="wrap-anywhere">Message from {viewing?.name}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-3 text-sm">
              <div>
                <Label className="text-xs text-muted-foreground">Email</Label>
                <p>
                  <a href={`mailto:${viewing.email}`} className="text-primary wrap-anywhere hover:underline">
                    {viewing.email}
                  </a>
                </p>
              </div>
              {viewing.phone && (
                <div>
                  <Label className="text-xs text-muted-foreground">Phone</Label>
                  <p>
                    <a href={`tel:${viewing.phone}`} className="text-primary hover:underline">
                      {viewing.phone}
                    </a>
                  </p>
                </div>
              )}
              {viewing.subject && (
                <div>
                  <Label className="text-xs text-muted-foreground">Subject</Label>
                  <p className="wrap-anywhere">{viewing.subject}</p>
                </div>
              )}
              <div>
                <Label className="text-xs text-muted-foreground">Received</Label>
                <p>{new Date(viewing.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Message</Label>
                <p className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-muted/50 p-3 wrap-anywhere">
                  {viewing.message}
                </p>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button
              variant="destructive"
              onClick={() => setConfirmDelete(true)}
              disabled={deleteMut.isPending}
            >
              Delete
            </Button>
            {viewing && viewing.status !== "resolved" && (
              <Button
                onClick={() => {
                  statusMut.mutate({ id: viewing._id, status: "resolved" });
                  setViewing(null);
                }}
              >
                Mark resolved
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        onConfirm={() => viewing && deleteMut.mutate(viewing._id)}
        isPending={deleteMut.isPending}
        itemLabel="this message"
      />
    </div>
  );
}
