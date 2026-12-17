import { createFileRoute } from "@tanstack/react-router";
import { DataCard } from "@/components/admin/DataCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { unwrapList } from "@/lib/api-unwrap";
import * as userService from "@/services/userService";
import { LoadingRows, TableMessageRow } from "@/components/admin/LoadingRows";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { AdminPager } from "@/components/admin/AdminPager";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { getUser } from "@/lib/auth-store";
import { usePaginatedSearch } from "@/hooks/use-paginated-search";

export const Route = createFileRoute("/admin-dashboard/users")({
  component: UsersPage,
});

function UsersPage() {
  useBreadcrumbs([{ label: "Users" }]);
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const { data: usersRes, isLoading, isError, refetch } = useQuery({
    queryKey: ["ad-users", roleFilter],
    queryFn: () => userService.getAllUsers(roleFilter !== "all" ? { role: roleFilter } : undefined),
  });
  const users = unwrapList<any>(usersRes);

  const qc = useQueryClient();

  // The signed-in admin's own row can't change its role or status, so nobody
  // can lock themselves out of the admin panel by mistake.
  const me = getUser() as { id?: string; _id?: string } | null;
  const myId = me?.id ?? me?._id;

  // A role change waits for confirmation: one click could make someone an admin.
  const [roleTarget, setRoleTarget] = useState<{ id: string; name: string; role: string } | null>(null);

  // Confirm deactivation state: stores { id, isActive } of the targeted user
  const [deactivateTarget, setDeactivateTarget] = useState<{ id: string; isActive: boolean } | null>(null);

  const { search, setSearch, paginated, page, setPage, totalPages } = usePaginatedSearch(users, ["name", "email", "mobile"]);

  const roleMut = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => userService.updateUserByAdmin(id, { role }),
    onSuccess: () => {
      toast.success("Role updated");
      qc.invalidateQueries({ queryKey: ["ad-users"] });
      setRoleTarget(null);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? "Could not update role"),
  });

  const activeMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => userService.updateUserByAdmin(id, { isActive }),
    onSuccess: () => {
      toast.success("User status updated");
      qc.invalidateQueries({ queryKey: ["ad-users"] });
      setDeactivateTarget(null);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? "Could not update user"),
  });

  return (
    <div>
      <PageHeader title="Users" description="Search, filter and manage accounts." />
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-36 h-9"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="instructor">Instructor</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
        <Input
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
      </div>
      <DataCard>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Mobile</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && <LoadingRows colSpan={6} />}
            {!isLoading && !isError && paginated.map((u) => {
              const isMe = !!myId && u._id === myId;
              return (
                <TableRow key={u._id}>
                  <TableCell>
                    {u.name}
                    {isMe && (
                      <StatusBadge tone="info" dot={false} className="ml-2">
                        You
                      </StatusBadge>
                    )}
                  </TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>{u.mobile || "—"}</TableCell>
                  <TableCell>
                    <Select
                      value={u.role}
                      onValueChange={(v) => setRoleTarget({ id: u._id, name: u.name ?? u.email, role: v })}
                      disabled={isMe}
                    >
                      <SelectTrigger className="w-32 h-8"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="student">student</SelectItem>
                        <SelectItem value="instructor">instructor</SelectItem>
                        <SelectItem value="admin">admin</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    {u.isActive ? (
                      <StatusBadge tone="success">Active</StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral">Deactivated</StatusBadge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDeactivateTarget({ id: u._id, isActive: !u.isActive })}
                      disabled={activeMut.isPending || isMe}
                      title={isMe ? "You can't deactivate your own account" : undefined}
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {!isLoading && (isError || paginated.length === 0) && (
              <TableMessageRow colSpan={6} isError={isError} onRetry={refetch} search={search} noun="users" emptyText="No users found." />
            )}
          </TableBody>
        </Table>
      </DataCard>
      <AdminPager page={page} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmDeleteDialog
        open={!!roleTarget}
        onOpenChange={(o) => !o && setRoleTarget(null)}
        onConfirm={() => roleTarget && roleMut.mutate({ id: roleTarget.id, role: roleTarget.role })}
        isPending={roleMut.isPending}
        confirmLabel="Change role"
        description={
          roleTarget
            ? `Change ${roleTarget.name}'s role to ${roleTarget.role}?${
                roleTarget.role === "admin" ? " Admins can edit all content and manage every user." : ""
              }`
            : undefined
        }
      />

      <ConfirmDeleteDialog
        open={!!deactivateTarget}
        onOpenChange={(o) => !o && setDeactivateTarget(null)}
        onConfirm={() => deactivateTarget && activeMut.mutate(deactivateTarget)}
        isPending={activeMut.isPending}
        confirmLabel={deactivateTarget?.isActive ? "Activate" : "Deactivate"}
        description={
          deactivateTarget?.isActive
            ? "This will restore access for this user."
            : "This will revoke access for this user. You can reactivate them later."
        }
      />
    </div>
  );
}
