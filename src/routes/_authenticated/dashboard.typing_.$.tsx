import { createFileRoute, redirect } from "@tanstack/react-router";

// Old /dashboard/typing/<slug>, …/test and …/result/<id> links: same page under
// /dashboard/typing-test, keeping the query string and hash.
export const Route = createFileRoute("/_authenticated/dashboard/typing_/$")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: location.href.replace(/^\/dashboard\/typing/, "/dashboard/typing-test") });
  },
});
