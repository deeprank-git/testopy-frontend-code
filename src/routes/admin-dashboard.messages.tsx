import { createFileRoute } from "@tanstack/react-router";
import { DataCard } from "@/components/admin/DataCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { unwrapList } from "@/lib/api-unwrap";
import * as contactService from "@/services/contactService";
import type { ContactMessage, ContactStatus } from "@/services/contactService";
import { LoadingRows, TableMessageRow } from "@/components/admin/LoadingRows";
import { AdminPager } from "@/components/admin/AdminPager";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { usePaginatedSearch } from "@/hooks/use-paginated-search";

type ApiError = { response?: { data?: { message?: string } } };

export const Route = createFileRoute("/admin-dashboard/messages")({
  component: MessagesPage,
});

const STATUS_TINT: Record<ContactStatus, string> = {
  new: "bg-warning/15 text-warning-foreground border-warning/30",
  read: "",
  resolved: "bg-success/15 text-success-foreground border-transparent",
};

function MessagesPage() {
  useBreadcrumbs([{ label: "Messages" }]);
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["ad-contact-messages", statusFilter],
    queryFn: () =>
      contactService.adminGetContactMessages(
        statusFilter === "all" ? undefined : { status: statusFilter as ContactStatus },
      ),
  });
  const messages = unwrapList<ContactMessage>(data);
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
  const refresh = () => qc.invalidateQueries({ queryKey: ["ad-contact-messages"] });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ContactStatus }) =>
      contactService.adminUpdateContactMessage(id, status),
    onSuccess: refresh,
    onError: (err: ApiError) =>
      toast.error(err?.response?.data?.message ?? "Could not update message"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => contactService.adminDeleteContactMessage(id),
    onSuccess: () => {
      toast.success("Message deleted");
      setConfirmDelete(false);
      setViewing(null);
      refresh();
    },
    onError: (err: ApiError) =>
      toast.error(err?.response?.data?.message ?? "Could not delete message"),
  });

  // Opening a new message marks it read.
  const open = (m: ContactMessage) => {
    setViewing(m);
    if (m.status === "new") statusMut.mutate({ id: m._id, status: "read" });
  };

  return (
    <div>
      <PageHeader
        title="Contact Messages"
        description="Messages sent from the Contact Us page."
        actions={
          <>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="read">Read</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      />
      <div className="mb-2">
        <Input
          placeholder="Search messages…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
      </div>
      <DataCard>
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
            {isLoading && <LoadingRows colSpan={6} />}
            {!isLoading &&
              !isError &&
              paginated.map((m) => (
                <TableRow key={m._id}>
                  <TableCell>
                    {m.name}
                    <div className="text-xs text-muted-foreground">{m.email}</div>
                  </TableCell>
                  <TableCell>{m.phone || "—"}</TableCell>
                  <TableCell className="max-w-xs">
                    {m.subject && (
                      <div className="truncate text-xs font-medium text-primary">{m.subject}</div>
                    )}
                    <div className="truncate">{m.message}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_TINT[m.status]}>
                      {m.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{new Date(m.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => open(m)}>
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            {!isLoading && (isError || paginated.length === 0) && (
              <TableMessageRow
                colSpan={6}
                isError={isError}
                onRetry={refetch}
                search={search}
                noun="messages"
              />
            )}
          </TableBody>
        </Table>
      </DataCard>
      <AdminPager page={page} totalPages={totalPages} onPageChange={setPage} />

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Message from {viewing?.name}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-3 text-sm">
              <div>
                <Label className="text-xs text-muted-foreground">Email</Label>
                <p>
                  <a href={`mailto:${viewing.email}`} className="text-primary hover:underline">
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
                  <p>{viewing.subject}</p>
                </div>
              )}
              <div>
                <Label className="text-xs text-muted-foreground">Received</Label>
                <p>{new Date(viewing.createdAt).toLocaleString()}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Message</Label>
                <p className="whitespace-pre-wrap wrap-break-word max-h-72 overflow-y-auto">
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
