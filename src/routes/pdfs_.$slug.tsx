import { createFileRoute, redirect } from "@tanstack/react-router";

// Moved to /study-material/$slug. Kept so old links and search results still work.
export const Route = createFileRoute("/pdfs_/$slug")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/study-material/$slug", params, statusCode: 301 });
  },
});
