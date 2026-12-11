import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  Gauge,
  Keyboard,
  Play,
  Share2,
  Target,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { NotFoundState } from "@/components/admin/NotFoundState";
import { TypingBadges } from "@/components/site/typing/TypingBadges";
import { KeyboardChart } from "@/components/site/typing/KeyboardChart";
import { Leaderboard } from "@/components/site/typing/Leaderboard";
import { isConvertedLayout } from "@/lib/typing/engine";
import { LANGUAGE_LABELS, LAYOUT_LABELS, formatDuration } from "@/lib/typing/types";
import { typingRules } from "@/lib/typing/rules";
import { formatCount, type ApiError } from "@/lib/pdfs";
import { getTypingTest } from "@/services/typingService";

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
  const {
    data: test,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["typing-test", slug],
    queryFn: () => getTypingTest(slug),
    retry: (n, err) => (err as ApiError)?.response?.status !== 404 && n < 2,
  });
  const notFound = (error as ApiError | null)?.response?.status === 404;

  useEffect(() => {
    if (test?.title) document.title = `${test.title} | Testopy`;
  }, [test?.title]);

  // Honour #leaderboard links once the content exists.
  useEffect(() => {
    if (test && window.location.hash === "#leaderboard") {
      document.getElementById("leaderboard")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [test]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ title: test?.title, url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  const words = test?.passage?.trim().split(/\s+/) ?? [];
  const preview = words.slice(0, 60).join(" ") + (words.length > 60 ? " …" : "");

  return (
    <SiteShell>
      <div className="container mx-auto px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Typing Test", to: "/typing" },
            { label: test?.title ?? "Test" },
          ]}
        />

        {notFound ? (
          <div className="mt-8">
            <NotFoundState what="Typing test" backHref="/typing" backLabel="Back to typing tests" />
          </div>
        ) : isError ? (
          <Card className="mt-8 p-10 text-center">
            <p className="text-sm text-muted-foreground">Couldn't load this typing test.</p>
            <Button variant="outline" className="mt-4" onClick={() => refetch()}>
              Retry
            </Button>
          </Card>
        ) : isLoading || !test ? (
          <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
            <Card className="space-y-4 p-6">
              <Skeleton className="h-5 w-48 rounded-full" />
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-40 w-full" />
            </Card>
            <Card className="space-y-3 p-5">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-11 w-full" />
            </Card>
          </div>
        ) : (
          <>
            <Button variant="ghost" size="sm" asChild className="-ml-2 mt-3">
              <Link to="/typing">
                <ArrowLeft className="mr-1 h-4 w-4" /> All typing tests
              </Link>
            </Button>

            <div className="mt-2 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
              <div className="min-w-0 space-y-6">
                <Card className="space-y-4 p-5 md:p-6">
                  <TypingBadges test={test} />
                  <h1
                    className="font-display text-2xl font-extrabold leading-tight md:text-3xl"
                    lang={test.language}
                  >
                    {test.title}
                  </h1>
                  {test.description && (
                    <p
                      className="text-sm leading-relaxed text-muted-foreground"
                      lang={test.language}
                    >
                      {test.description}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      {
                        icon: Clock,
                        label: "Duration",
                        value: formatDuration(test.durationSeconds),
                      },
                      { icon: Gauge, label: "Target speed", value: `${test.targetWpm} WPM` },
                      { icon: Target, label: "Pass accuracy", value: `${test.passAccuracy}%` },
                      { icon: Users, label: "Attempts", value: formatCount(test.attemptCount) },
                    ].map(({ icon: Icon, label, value }) => (
                      <div key={label} className="rounded-xl border bg-muted/30 p-3">
                        <Icon className="h-4 w-4 text-primary" />
                        <div className="mt-1.5 font-semibold">{value}</div>
                        <div className="text-xs text-muted-foreground">{label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="lg" asChild>
                      <Link to="/typing/$slug/test" params={{ slug: test.slug }}>
                        <Play className="mr-1.5 h-5 w-5" /> Start typing
                      </Link>
                    </Button>
                    <Button size="lg" variant="outline" onClick={share}>
                      <Share2 className="mr-1.5 h-4 w-4" /> Share
                    </Button>
                  </div>
                </Card>

                <Card className="p-5 md:p-6">
                  <h2 className="font-semibold">Passage preview</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {test.wordCount} words in total
                  </p>
                  <p
                    lang={test.language}
                    className="mt-3 select-none rounded-lg bg-muted/40 p-4 text-base leading-loose"
                  >
                    {preview}
                  </p>
                </Card>

                <Card className="p-5 md:p-6">
                  <h2 className="font-semibold">How this test works</h2>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {[
                      {
                        icon: Timer,
                        title: "Timer starts on your first key",
                        text: "Read the passage first — the clock only runs once you type.",
                      },
                      {
                        icon: BarChart3,
                        title: "Live speed & accuracy",
                        text: "Watch your words per minute and mistakes as you go.",
                      },
                      {
                        icon: Trophy,
                        title: "Result & leaderboard",
                        text: "Get an exam-style result with every mistake marked.",
                      },
                    ].map(({ icon: Icon, title, text }) => (
                      <div key={title} className="rounded-xl border p-3">
                        <Icon className="h-5 w-5 text-primary" />
                        <p className="mt-2 text-sm font-medium">{title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{text}</p>
                      </div>
                    ))}
                  </div>

                  <h3 className="mt-5 text-sm font-semibold">Rules</h3>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {typingRules(test).map((r) => (
                      <li key={r} className="flex gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                  {test.instructions && (
                    <p
                      lang={test.language}
                      className="mt-4 whitespace-pre-line rounded-lg border bg-muted/30 p-3 text-sm"
                    >
                      {test.instructions}
                    </p>
                  )}
                </Card>

                {isConvertedLayout(test.keyboardLayout) && (
                  <Card className="p-5 md:p-6">
                    <h2 className="flex items-center gap-2 font-semibold">
                      <Keyboard className="h-4 w-4 text-primary" /> How to type —{" "}
                      {LAYOUT_LABELS[test.keyboardLayout]}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Big letter = key alone, small coloured letter = with Shift.
                      {test.keyboardLayout === "remington_gail" &&
                        " Type ि (f) before the letter and reph र् (Shift+Z) after it — just like a typewriter."}
                    </p>
                    <KeyboardChart
                      layout={test.keyboardLayout}
                      language={test.language}
                      className="mt-3"
                    />
                    <p className="mt-2 text-xs text-muted-foreground">
                      Needs a physical keyboard — on a phone, choose a test with the “Own keyboard”
                      layout.
                    </p>
                  </Card>
                )}
              </div>

              <div className="space-y-4 lg:sticky lg:top-24">
                <Card className="p-5">
                  <h2 className="mb-3 font-semibold">Test details</h2>
                  <dl className="space-y-2.5 text-sm">
                    {[
                      ["Language", LANGUAGE_LABELS[test.language]],
                      ["Keyboard", LAYOUT_LABELS[test.keyboardLayout]],
                      ["Exam", test.examName],
                      ["Category", test.category?.name],
                      ["Words", String(test.wordCount)],
                      ["Backspace", test.allowBackspace ? "Allowed" : "Disabled"],
                    ]
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">{k}</dt>
                          <dd className="text-right font-medium">{v}</dd>
                        </div>
                      ))}
                  </dl>
                  <Button asChild className="mt-4 w-full">
                    <Link to="/typing/$slug/test" params={{ slug: test.slug }}>
                      <Play className="mr-1.5 h-4 w-4" /> Start typing
                    </Link>
                  </Button>
                </Card>
                <Leaderboard slug={test.slug} />
              </div>
            </div>
          </>
        )}
      </div>
    </SiteShell>
  );
}
