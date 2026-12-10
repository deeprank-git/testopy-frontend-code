import { createFileRoute, Link, useBlocker } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Keyboard, Loader2, MonitorSmartphone, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { NotFoundState } from "@/components/admin/NotFoundState";
import { TypingBadges } from "@/components/site/typing/TypingBadges";
import { PassageView } from "@/components/site/typing/PassageView";
import { KeyboardChart } from "@/components/site/typing/KeyboardChart";
import { ResultView } from "@/components/site/typing/ResultView";
import { useTypingEngine } from "@/hooks/use-typing-engine";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/hooks/use-auth";
import { isConvertedLayout, liveStats, splitWords } from "@/lib/typing/engine";
import { typingRules } from "@/lib/typing/rules";
import {
  LANGUAGE_TAGS,
  formatClock,
  type TypingAttempt,
  type TypingTest,
} from "@/lib/typing/types";
import type { ApiError } from "@/lib/pdfs";
import { getTypingTest, startTypingAttempt, submitTypingAttempt } from "@/services/typingService";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/typing_/$slug_/test")({
  head: () => ({
    meta: [{ title: "Typing Test | Testopy" }, { name: "robots", content: "noindex" }],
  }),
  component: TypingTestPage,
});

function TypingTestPage() {
  const { slug } = Route.useParams();
  const [run, setRun] = useState(0);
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
    if (test?.title) document.title = `${test.title} — Test | Testopy`;
  }, [test?.title]);

  return (
    <SiteShell>
      <div className="container mx-auto max-w-5xl px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs
          items={[
            { label: "Typing Test", to: "/typing" },
            {
              label: test?.title ?? "Test",
              to: test ? `/typing/${encodeURIComponent(test.slug)}` : undefined,
            },
            { label: "Test" },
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
          <div className="mt-5 space-y-4">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        ) : (
          // A new key = a fresh attempt (Try again).
          <TypingRunner key={run} test={test} onRetry={() => setRun((n) => n + 1)} />
        )}
      </div>
    </SiteShell>
  );
}

type Phase = "ready" | "running" | "submitting" | "failed" | "done";

function TypingRunner({ test, onRetry }: { test: TypingTest; onRetry: () => void }) {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const passage = test.passage ?? "";
  const words = useMemo(() => splitWords(passage), [passage]);
  const converted = isConvertedLayout(test.keyboardLayout);
  const lang = LANGUAGE_TAGS[test.language];

  const [phase, setPhaseState] = useState<Phase>("ready");
  const phaseRef = useRef<Phase>("ready");
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<TypingAttempt | null>(null);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const startedAt = useRef(0);
  const attemptPromise = useRef<Promise<string> | null>(null);
  const textRef = useRef("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const engine = useTypingEngine({
    layout: test.keyboardLayout,
    language: test.language,
    allowBackspace: test.allowBackspace,
    disabled: phase !== "ready" && phase !== "running",
    onFirstInput: () => {
      startedAt.current = Date.now();
      setNow(Date.now());
      setPhase("running");
      const p = startTypingAttempt(test.slug).then((r) => r.attemptId);
      attemptPromise.current = p;
      p.catch(() => {
        toast.error("Couldn't start the test. Check your internet connection and try again.");
        attemptPromise.current = null;
        setPhase("ready");
        engine.reset();
      });
    },
  });
  textRef.current = engine.text;

  const elapsed = phase === "ready" ? 0 : Math.max(0, (now - startedAt.current) / 1000);
  const remaining = test.durationSeconds - elapsed;

  const submit = useCallback(async () => {
    if (phaseRef.current !== "running" && phaseRef.current !== "failed") return;
    if (!attemptPromise.current) return;
    setPhase("submitting");
    try {
      const id = await attemptPromise.current;
      const attempt = await submitTypingAttempt(id, textRef.current);
      setResult(attempt);
      setPhase("done");
      queryClient.invalidateQueries({ queryKey: ["typing-leaderboard", test.slug] });
      queryClient.invalidateQueries({ queryKey: ["my-typing-attempts"] });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setPhase("failed");
      toast.error(
        (err as ApiError)?.response?.data?.message ??
          "Couldn't submit. Your typing is kept — try again.",
      );
    }
  }, [queryClient, test.slug]);

  // Clock: tick while running; submit automatically when time is up.
  useEffect(() => {
    if (phase !== "running") return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (phase === "running" && remaining <= 0) submit();
  }, [phase, remaining, submit]);

  useBlocker({
    shouldBlockFn: () =>
      phaseRef.current === "running" &&
      !window.confirm("Leave the test? Your typing will be lost."),
    enableBeforeUnload: () => phaseRef.current === "running",
  });

  const secondBucket = Math.floor(elapsed);
  const stats = useMemo(
    () => liveStats(passage, engine.text, secondBucket),
    [passage, engine.text, secondBucket],
  );

  if (phase === "done" && result) {
    return (
      <div className="mt-5">
        <ResultView
          attempt={result}
          test={{ ...test, slug: test.slug }}
          isGuest={!user}
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (converted && isMobile) {
    return (
      <Card className="mt-6 flex flex-col items-center p-8 text-center">
        <MonitorSmartphone className="h-10 w-10 text-primary" />
        <p className="mt-3 font-semibold">This test needs a computer keyboard</p>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          {test.title} uses the {test.keyboardLayout === "inscript" ? "Inscript" : "Remington GAIL"}{" "}
          layout, which needs a physical keyboard. Open it on a computer, or pick a test with the
          “Own keyboard” layout.
        </p>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/typing/$slug" params={{ slug: test.slug }}>
              <ArrowLeft className="mr-1 h-4 w-4" /> Back
            </Link>
          </Button>
          <Button asChild>
            <Link to="/typing">All typing tests</Link>
          </Button>
        </div>
      </Card>
    );
  }

  const busy = phase === "submitting";
  const timeLow = phase === "running" && remaining < 60;

  return (
    <div className="mt-4 space-y-4">
      <Card className="sticky top-16 z-20 flex flex-wrap items-center gap-x-5 gap-y-2 p-3 md:p-4">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold" lang={lang}>
            {test.title}
          </p>
          <TypingBadges test={test} showExam={false} className="mt-1" />
        </div>
        <div className="flex items-center gap-4 text-center tabular-nums">
          <div>
            <div
              className={cn(
                "font-display text-2xl font-extrabold",
                timeLow && "animate-pulse text-red-600",
              )}
            >
              {formatClock(phase === "ready" ? test.durationSeconds : remaining)}
            </div>
            <div className="text-[11px] text-muted-foreground">time left</div>
          </div>
          <div>
            <div className="text-lg font-bold">{stats.wpm}</div>
            <div className="text-[11px] text-muted-foreground">WPM</div>
          </div>
          <div>
            <div className="text-lg font-bold">{stats.accuracy}%</div>
            <div className="text-[11px] text-muted-foreground">accuracy</div>
          </div>
          <div className="hidden sm:block">
            <div className="text-lg font-bold">
              {Math.min(stats.typedWords, words.length)}/{words.length}
            </div>
            <div className="text-[11px] text-muted-foreground">words</div>
          </div>
        </div>
        <div className="flex gap-2">
          {converted && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowKeyboard((v) => !v)}
              aria-pressed={showKeyboard}
            >
              <Keyboard className="mr-1 h-4 w-4" /> {showKeyboard ? "Hide" : "Show"} keyboard
            </Button>
          )}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" disabled={phase !== "running"}>
                <Send className="mr-1 h-4 w-4" /> Submit
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Submit your test?</AlertDialogTitle>
                <AlertDialogDescription>
                  You still have {formatClock(remaining)} left. Your result is calculated from what
                  you've typed so far.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel onClick={() => inputRef.current?.focus()}>
                  Keep typing
                </AlertDialogCancel>
                <AlertDialogAction onClick={submit}>Submit</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </Card>

      {showKeyboard && <KeyboardChart layout={test.keyboardLayout} language={test.language} />}

      <PassageView
        words={words}
        wordStates={stats.wordStates}
        currentIndex={stats.currentIndex}
        lang={lang}
      />

      <div className="relative">
        <Textarea
          ref={inputRef}
          lang={lang}
          rows={6}
          autoFocus
          aria-label="Type the passage here"
          placeholder={
            converted
              ? "Start typing — the timer starts with your first key. Keep your computer on English (US) input."
              : "Start typing — the timer starts with your first key."
          }
          className="resize-none text-lg leading-relaxed md:text-xl"
          {...engine.inputProps}
        />
        {busy && (
          <div className="absolute inset-0 grid place-items-center rounded-md bg-background/70">
            <span className="inline-flex items-center gap-2 text-sm font-medium">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking your typing…
            </span>
          </div>
        )}
      </div>

      {phase === "failed" && (
        <Card className="flex flex-col items-center gap-3 border-red-200 p-4 sm:flex-row">
          <p className="flex-1 text-sm">Your test couldn't be submitted. Your typing is kept.</p>
          <Button onClick={submit}>Try submitting again</Button>
        </Card>
      )}

      {phase === "ready" && (
        <Card className="p-4 md:p-5">
          <h2 className="text-sm font-semibold">Before you start</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {typingRules(test).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
