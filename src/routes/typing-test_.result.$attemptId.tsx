import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { NotFoundState } from "@/components/admin/NotFoundState";
import { ResultView } from "@/components/site/typing/ResultView";
import { useAuth } from "@/hooks/use-auth";
import { testOf } from "@/lib/typing/types";
import type { ApiError } from "@/lib/study-material";
import { getTypingAttempt } from "@/services/typingService";

export const Route = createFileRoute("/typing-test_/result/$attemptId")({
  head: () => ({
    meta: [{ title: "Typing Test Result | Testopy" }, { name: "robots", content: "noindex" }],
  }),
  component: TypingResultPage,
});

function TypingResultPage() {
  const { attemptId } = Route.useParams();
  const { user } = useAuth();
  const {
    data: attempt,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["typing-attempt", attemptId],
    queryFn: () => getTypingAttempt(attemptId),
    retry: (n, err) => ![403, 404].includes((err as ApiError)?.response?.status ?? 0) && n < 2,
  });
  const status = (error as ApiError | null)?.response?.status;
  const test = attempt ? testOf(attempt) : null;

  return (
    <SiteShell>
      <div className="container mx-auto max-w-5xl px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs
          items={[{ label: "Typing Test", to: "/typing-test" }, { label: test?.title ?? "Result" }]}
        />
        {status === 404 || status === 403 || (attempt && attempt.status !== "submitted") ? (
          <div className="mt-8">
            <NotFoundState what="Result" backHref="/typing-test" backLabel="Back to typing tests" />
          </div>
        ) : error ? (
          <Card className="mt-8 p-10 text-center">
            <p className="text-sm text-muted-foreground">Couldn't load this result.</p>
            <Button variant="outline" className="mt-4" onClick={() => refetch()}>
              Retry
            </Button>
          </Card>
        ) : isLoading || !attempt || !test ? (
          <div className="mt-5 space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          <div className="mt-5">
            <ResultView attempt={attempt} test={test} isGuest={!user && !attempt.user} />
          </div>
        )}
      </div>
    </SiteShell>
  );
}
