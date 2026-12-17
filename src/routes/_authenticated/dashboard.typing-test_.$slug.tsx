import { createFileRoute } from "@tanstack/react-router";
import { TypingDetails } from "@/components/site/typing/TypingDetails";

// The typing test's details page, inside the dashboard layout.
export const Route = createFileRoute("/_authenticated/dashboard/typing-test_/$slug")({
  head: () => ({ meta: [{ title: "Typing Test | Testopy" }] }),
  component: DashboardTypingDetailPage,
});

function DashboardTypingDetailPage() {
  const { slug } = Route.useParams();
  return (
    <div className="pb-16">
      <TypingDetails slug={slug} inDashboard />
    </div>
  );
}
