import { createFileRoute, redirect } from "@tanstack/react-router";

// The typing test now lives inside the dashboard. Kept as a redirect so old
// links and bookmarks still work; guests are sent on to login from there.
export const Route = createFileRoute("/typing-test_/$slug_/test")({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: "/dashboard/typing-test/$slug/test",
      params: { slug: params.slug },
    });
  },
});
