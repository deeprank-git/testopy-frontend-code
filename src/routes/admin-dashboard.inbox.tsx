import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { notificationsSearchSchema, type NotificationsFilter } from "@/lib/notifications";
import { MyNotificationsView } from "@/components/site/MyNotificationsView";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";

// Notifications sent to the signed-in admin (the bell's "View all"). Sending
// notifications to students is the separate Notifications page.
export const Route = createFileRoute("/admin-dashboard/inbox")({
  validateSearch: (s) => notificationsSearchSchema.parse(s),
  component: AdminInboxPage,
});

function AdminInboxPage() {
  useBreadcrumbs([{ label: "Inbox" }]);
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
    <div>
      <PageHeader title="Inbox" description="Notifications sent to your account, newest first." />
      <MyNotificationsView filter={filter} unread={unread} onChange={setSearch} />
    </div>
  );
}
