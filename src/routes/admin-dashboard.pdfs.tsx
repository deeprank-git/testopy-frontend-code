import { createFileRoute, redirect } from "@tanstack/react-router";

// Moved to /admin-dashboard/study-material. Kept so old bookmarks still work.
export const Route = createFileRoute("/admin-dashboard/pdfs")({
  beforeLoad: () => {
    throw redirect({ to: "/admin-dashboard/study-material" });
  },
});
