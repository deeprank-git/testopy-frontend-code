import { createFileRoute } from "@tanstack/react-router";
import { TestBrowser } from "@/components/site/TestBrowser";

// Same layout as the Mock Tests page (see components/site/TestBrowser.tsx).
export const Route = createFileRoute("/_authenticated/dashboard/previous-year-papers")({
  component: () => <TestBrowser paperType="previous_year" />,
});
