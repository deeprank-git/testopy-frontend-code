import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { notificationsSearchSchema, type NotificationsFilter } from "@/lib/notifications";
import { MyNotificationsView } from "@/components/site/MyNotificationsView";

export const Route = createFileRoute("/_authenticated/dashboard/notifications")({
  validateSearch: (s) => notificationsSearchSchema.parse(s),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { filter = "all", unread = false } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const setSearch = (next: { filter: NotificationsFilter; unread: boolean }) =>
    navigate({
      search: {
        filter: next.filter === "all" ? undefined : next.filter,
        unread: next.unread ? true : undefined,
      },
      replace: true,
    });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold">
          Notifications <Bell className="h-5 w-5 text-primary" />
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything we've sent you, newest first.
        </p>
      </div>
      <MyNotificationsView filter={filter} unread={unread} onChange={setSearch} />
    </div>
  );
}
