import { createFileRoute, redirect } from "@tanstack/react-router";

// Moved to /dashboard/typing-test. Kept so old bookmarks still work.
export const Route = createFileRoute("/_authenticated/dashboard/typing")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: location.href.replace(/^\/dashboard\/typing/, "/dashboard/typing-test") });
  },
});
