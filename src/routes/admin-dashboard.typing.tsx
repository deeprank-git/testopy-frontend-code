import { createFileRoute, redirect } from "@tanstack/react-router";

// Moved to /admin-dashboard/typing-test. Kept so old bookmarks still work.
export const Route = createFileRoute("/admin-dashboard/typing")({
  beforeLoad: () => {
    throw redirect({ to: "/admin-dashboard/typing-test" });
  },
});
