import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site/SiteShell";
import { TypingDetails } from "@/components/site/typing/TypingDetails";
import { typingTestQuery } from "@/lib/typing/queries";
import { loadHeadData, pageHead, typingSeo } from "@/lib/page-meta";

export const Route = createFileRoute("/typing-test_/$slug")({
  // Loads the test into the query cache for the page below, and builds the
  // page title from it (lib/page-meta.ts).
  loader: ({ params, context: { queryClient } }) =>
    loadHeadData(async () => {
      const test = await queryClient.ensureQueryData({
        ...typingTestQuery(params.slug),
        revalidateIfStale: true,
      });
      return test ? typingSeo(test, `/typing-test/${params.slug}`) : null;
    }),
  head: ({ loaderData, params }) =>
    pageHead({
      ...(loaderData?.item ?? {
        title: "Typing Test",
        description: "Free online typing test with exam-style scoring on Testopy.",
      }),
      path: `/typing-test/${params.slug}`,
      noindex: loaderData?.notFound,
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
