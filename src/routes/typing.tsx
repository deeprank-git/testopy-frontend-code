import { createFileRoute, redirect } from "@tanstack/react-router";

// Typing tests moved to /typing-test. Kept so old links and search results still work.
export const Route = createFileRoute("/typing")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: location.href.replace(/^\/typing/, "/typing-test"), statusCode: 301 });
  },
});
