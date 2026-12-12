import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { TypingDetails } from "@/components/site/typing/TypingDetails";

export const Route = createFileRoute("/typing_/$slug")({
  head: () => ({
    meta: [
      { title: "Typing Test | Testopy" },
      {
        name: "description",
        content: "Free online typing test with exam-style scoring on Testopy.",
      },
    ],
  }),
  component: TypingDetailPage,
});

function TypingDetailPage() {
  const { slug } = Route.useParams();
  return (
    <SiteShell>
      <div className="container mx-auto px-4 pb-16 pt-6 lg:px-6">
        <TypingDetails slug={slug} />
      </div>
    </SiteShell>
  );
}
