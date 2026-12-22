import { createFileRoute, redirect } from "@tanstack/react-router";

// Old /typing/<slug>, /typing/<slug>/test and /typing/result/<id> links: same
// page under /typing-test, keeping the query string and hash.
export const Route = createFileRoute("/typing_/$")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: location.href.replace(/^\/typing/, "/typing-test"), statusCode: 301 });
  },
});
