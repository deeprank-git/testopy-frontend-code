import { createFileRoute } from "@tanstack/react-router";
import { TestBrowser } from "@/components/site/TestBrowser";

export const Route = createFileRoute("/_authenticated/dashboard/mock-tests")({
  component: () => <TestBrowser paperType="mock" />,
});
