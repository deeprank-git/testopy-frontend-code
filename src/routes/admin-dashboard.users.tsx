import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserAvatar } from "@/components/brand/UserAvatar";
import { DataCard, SearchInput } from "@/components/admin/DataCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { FilterChips } from "@/components/admin/FilterChips";
import { LoadingRows, TableMessageRow } from "@/components/admin/LoadingRows";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { AdminPager } from "@/components/admin/AdminPager";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { apiError } from "@/lib/admin/ui-helpers";
import { getUser } from "@/lib/auth-store";
import * as userService from "@/services/userService";

export const Route = createFileRoute("/admin-dashboard/users")({
  component: UsersPage,
});

type Role = "student" | "instructor" | "admin";
type RoleFilter = "all" | Role;
type User = {
  _id: string;
  name?: string;
  email: string;
  mobile?: string;
  role: Role;
  isActive?: boolean;
  createdAt?: string;
  profilePicture?: string;
  avatar?: string;
  gender?: string;
};
type UsersPageRes = { data?: User[]; total?: number; pages?: number };

const PAGE_SIZE = 20;
const ROLES: Role[] = ["student", "instructor", "admin"];
const ROLE_LABEL: Record<Role, string> = { student: "Student", instructor: "Instructor", admin: "Admin" };

function UsersPage() {
  useBreadcrumbs([{ label: "Users" }]);
  const qc = useQueryClient();

  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 300);
  const [page, setPage] = useState(1);

  // Paged and searched on the server, so the page stays fast however many
  // accounts there are.
  const usersQuery = useQuery({
    queryKey: ["ad-users", roleFilter, search, page],
    queryFn: () =>
      userService.getAllUsers({
        page,
        limit: PAGE_SIZE,
        ...(roleFilter !== "all" ? { role: roleFilter } : {}),
        ...(search ? { search } : {}),
      }) as Promise<UsersPageRes>,
    placeholderData: keepPreviousData,
  });
  const users = usersQuery.data?.data ?? [];
  const total = usersQuery.data?.total ?? 0;
  const totalPages = usersQuery.data?.pages ?? 1;

  // The signed-in admin's own row can't change its role or status (the API
  // refuses it too), so nobody can lock themselves out of the admin panel.
  const me = getUser() as { id?: string; _id?: string } | null;
  const myId = me?.id ?? me?._id;

  // A role change waits for confirmation: one click could make someone an admin.
  const [roleTarget, setRoleTarget] = useState<{ id: string; name: string; role: Role } | null>(
    null,
  );
  const [statusTarget, setStatusTarget] = useState<{ id: string; isActive: boolean } | null>(null);

  const roleMut = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) =>
      userService.updateUserByAdmin(id, { role }),
    onSuccess: () => {
      toast.success("Role updated");
      qc.invalidateQueries({ queryKey: ["ad-users"] });
      setRoleTarget(null);
    },
    onError: (err) => toast.error(apiError(err, "Could not update role")),
  });

  const activeMut = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      userService.updateUserByAdmin(id, { isActive }),
    onSuccess: () => {
      toast.success("User status updated");
      qc.invalidateQueries({ queryKey: ["ad-users"] });
      setStatusTarget(null);
    },
    onError: (err) => toast.error(apiError(err, "Could not update user")),
  });

  const changeFilter = (v: RoleFilter) => {
    setRoleFilter(v);
    setPage(1);
  };
  const changeSearch = (v: string) => {
    setSearchInput(v);
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        title="Users"
        description="Search, filter and manage accounts."
        meta={usersQuery.isSuccess ? <span>{total.toLocaleString()} matching</span> : undefined}
      />

      <DataCard
        toolbar={
          <>
            <FilterChips<RoleFilter>
              value={roleFilter}
              onChange={changeFilter}
              options={[
                { value: "all", label: "All" },
                ...ROLES.map((r) => ({ value: r, label: `${ROLE_LABEL[r]}s` })),
              ]}
            />
            <SearchInput
              value={searchInput}
              onChange={changeSearch}
              placeholder="Search name, email or mobile…"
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
              <TableHead className="min-w-[220px]">User</TableHead>
              <TableHead>Mobile</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersQuery.isLoading && <LoadingRows colSpan={6} />}
            {!usersQuery.isLoading &&
              !usersQuery.isError &&
              users.map((u) => {
                const isMe = !!myId && u._id === myId;
                const active = u.isActive !== false;
                return (
                  <TableRow key={u._id} className={active ? undefined : "opacity-70"}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <UserAvatar user={u} className="h-9 w-9" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-medium">
                            <span className="truncate">{u.name || "-"}</span>
                            {isMe && (
                              <StatusBadge tone="info" dot={false}>
                                You
                              </StatusBadge>
                            )}
                          </div>
                          <div className="truncate text-xs text-muted-foreground">{u.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{u.mobile || "-"}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "-"}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={u.role}
                        onValueChange={(v) =>
                          setRoleTarget({ id: u._id, name: u.name || u.email, role: v as Role })
                        }
                        disabled={isMe}
                      >
                        <SelectTrigger className="h-8 w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.map((r) => (
                            <SelectItem key={r} value={r}>
                              {ROLE_LABEL[r]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      {active ? (
                        <StatusBadge tone="success">Active</StatusBadge>
                      ) : (
                        <StatusBadge tone="neutral">Deactivated</StatusBadge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setStatusTarget({ id: u._id, isActive: !active })}
                        disabled={activeMut.isPending || isMe}
                        title={isMe ? "You can't deactivate your own account" : undefined}
                      >
                        {active ? "Deactivate" : "Activate"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            {!usersQuery.isLoading && (usersQuery.isError || users.length === 0) && (
              <TableMessageRow
                colSpan={6}
                isError={usersQuery.isError}
                onRetry={() => usersQuery.refetch()}
                search={search}
                noun="users"
                emptyText="No users found."
              />
            )}
          </TableBody>
        </Table>
      </DataCard>

      <ConfirmDeleteDialog
        open={!!roleTarget}
        onOpenChange={(o) => !o && setRoleTarget(null)}
        onConfirm={() => roleTarget && roleMut.mutate({ id: roleTarget.id, role: roleTarget.role })}
        isPending={roleMut.isPending}
        confirmLabel="Change role"
        description={
          roleTarget
            ? `Change ${roleTarget.name}'s role to ${ROLE_LABEL[roleTarget.role]}?${
                roleTarget.role === "admin"
                  ? " Admins can edit all content and manage every user."
                  : ""
              }`
            : undefined
        }
      />

      <ConfirmDeleteDialog
        open={!!statusTarget}
        onOpenChange={(o) => !o && setStatusTarget(null)}
        onConfirm={() => statusTarget && activeMut.mutate(statusTarget)}
        isPending={activeMut.isPending}
        confirmLabel={statusTarget?.isActive ? "Activate" : "Deactivate"}
        description={
          statusTarget?.isActive
            ? "This will restore access for this user."
            : "This will revoke access for this user. You can reactivate them later."
        }
      />
    </div>
  );
}
