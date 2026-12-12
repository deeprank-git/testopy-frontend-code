import { createFileRoute, redirect } from "@tanstack/react-router";
import { requireLogin } from "@/lib/require-login";
import { AdminShell } from "@/components/admin/AdminShell";

export const Route = createFileRoute("/admin-dashboard")({
  ssr: false,
  // Guests use the normal login page and come back here; signed-in
  // non-admins are sent to their own dashboard.
  beforeLoad: ({ location }) => {
    const { user } = requireLogin(location.href);
    if (user.role !== "admin") {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: AdminShell,
});
