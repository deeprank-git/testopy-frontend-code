import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Clock, ChevronLeft, ChevronRight, Bookmark, AlertCircle, Flag, FileText, Award, AlertTriangle, Pause, Play, Loader2, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import * as testAttemptService from "@/services/testAttemptService";
import * as testService from "@/services/testService";
import * as questionService from "@/services/questionService";
import * as reportService from "@/services/reportService";
import { unwrapItem, unwrapList } from "@/lib/api-unwrap";
import { isTestVisible } from "@/lib/publish";
import { Logo } from "@/components/site/Logo";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { OptionImage, QuestionImage } from "@/components/site/QuestionImage";
import { resolveMediaUrl } from "@/services/mediaService";
import { toast } from "sonner";
import { seriesLogoUrl } from "@/lib/series-logo";

export const Route = createFileRoute("/_authenticated/test/$testId")({
  component: TestEngine,
});

const OPTION_LETTERS = ["A", "B", "C", "D", "E"];

type Question = {
  _id: string;
  questionText: string;
  image?: string;
  options: { text: string; image?: string }[];
  marks: number;
  negativeMarks: number;
};

function TestEngine() {
  const { testId } = Route.useParams();
  const navigate = useNavigate();

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);

  const [index, setIndex] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const [loadingQuestion, setLoadingQuestion] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState<Set<number>>(new Set());
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [visited, setVisited] = useState<Set<number>>(new Set());

  const [time, setTime] = useState<number | null>(null);
  const [status, setStatus] = useState<"in-progress" | "paused">("in-progress");
  const [pausing, setPausing] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reporting, setReporting] = useState(false);

  const { data: testRes, isLoading: testLoading } = useQuery({
    queryKey: ["test-detail", testId],
    queryFn: () => testService.getTestById(testId),
  });
  const test = unwrapItem<any>(testRes);
  const sections: any[] = test?.sections ?? [];
  const logoUrl = seriesLogoUrl(test?.testSeries);
  // Backend documents that GET /tests/:id already 404s for a test that isn't
  // visible to the caller, but that hasn't held up in practice for a real
  // student session, so re-check here too — this test's own attempt-start
  // effect below already fired by the time this data lands, but rendering
  // the actual question/answer UI is still blocked below if this is false.
  const testNotVisible = !testLoading && !!test && !isTestVisible(test);

  useEffect(() => {
    if (!testNotVisible) return;
    toast.error("This test is not available.");
    navigate({ to: "/dashboard/mock-tests" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testNotVisible]);

  // Each question now carries its own `section` (an ObjectId into
  // test.sections[]) — fetch the full question list (index/order + section
  // only, no answers) once so every question can be bucketed by its real
  // section instead of guessing from the admin-configured no_of_questions
  // counts. Sorted by `order` to line up with the attempt's 0-based index.
  const { data: questionsRes } = useQuery({
    queryKey: ["test-questions", testId],
    queryFn: () => questionService.getQuestionsByTest(testId),
  });
  const orderedQuestions = useMemo(() => {
    const list = unwrapList<any>(questionsRes);
    return [...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [questionsRes]);

  const sectionBuckets = useMemo(() => {
    if (sections.length === 0) return [];
    const defaultSectionId = sections[0]._id;
    const indicesBySection = new Map<string, number[]>(sections.map((s) => [s._id, []]));
    orderedQuestions.forEach((q, i) => {
      const raw = q?.section;
      const sid = (typeof raw === "string" ? raw : raw?._id) ?? defaultSectionId;
      const bucketId = indicesBySection.has(sid) ? sid : defaultSectionId;
      indicesBySection.get(bucketId)!.push(i);
    });
    return sections.map((s) => ({ section: s, indices: indicesBySection.get(s._id) ?? [] }));
  }, [sections, orderedQuestions]);

  const activeSectionIdx = sectionBuckets.findIndex((b) => b.indices.includes(index));
  const activeIndices = activeSectionIdx >= 0
    ? sectionBuckets[activeSectionIdx].indices
    : Array.from({ length: totalQuestions }, (_, k) => k);

  const gotoSection = (bucketIdx: number) => {
    const b = sectionBuckets[bucketIdx];
    if (!b || b.indices.length === 0) return;
    goto(b.indices[0]);
  };

  // Start (or resume) the attempt
  useEffect(() => {
    let cancelled = false;
    testAttemptService
      .startTest(testId)
      .then((res) => {
        if (cancelled) return;
        const attempt = unwrapItem<any>(res);
        if (!attempt) throw new Error("Could not start test");
        setAttemptId(attempt._id);
        setIndex(attempt.currentQuestionIndex ?? 0);
        // Reload / navigate-away-and-back mid-test lands here too (this call
        // resumes an existing in-progress attempt) — if the attempt was left
        // paused, render the paused state immediately with the server's
        // frozen remainingSeconds instead of starting a running countdown.
        if (attempt.status === "paused") {
          setStatus("paused");
          if (typeof attempt.remainingSeconds === "number") setTime(attempt.remainingSeconds);
        } else {
          setStatus("in-progress");
          // remainingSeconds accounts for earlier pauses; expiresAt doesn't.
          setExpiresAt(
            typeof attempt.remainingSeconds === "number"
              ? new Date(Date.now() + attempt.remainingSeconds * 1000).toISOString()
              : attempt.expiresAt,
          );
        }
      })
      .catch((err) => {
        toast.error(err?.response?.data?.message ?? "Could not start this test");
        navigate({ to: "/dashboard/mock-tests" });
      })
      .finally(() => !cancelled && setStarting(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testId]);

  // Load current question. Not while paused: the server refuses (the timer is
  // frozen, so reading questions then would be free time), and the paused
  // screen below shows instead. Resuming flips status, which loads it.
  useEffect(() => {
    if (!attemptId || status === "paused") return;
    let cancelled = false;
    setLoadingQuestion(true);
    testAttemptService
      .getQuestionByIndex(attemptId, index)
      .then((res) => {
        if (cancelled) return;
        const data = unwrapItem<any>(res);
        if (!data) throw new Error("Could not load question");
        setQuestion(data.question);
        setTotalQuestions(data.totalQuestions);
        setSelected(data.selectedOption ?? null);
        if (data.selectedOption !== null && data.selectedOption !== undefined) {
          setAnswered((a) => new Set(a).add(index));
        }
        // Deadline from the server's remainingSeconds, which accounts for time
        // spent paused. The raw expiresAt doesn't: it's the original deadline,
        // so using it after a pause would take the paused time off the clock.
        if (typeof data.remainingSeconds === "number") {
          setExpiresAt(new Date(Date.now() + data.remainingSeconds * 1000).toISOString());
        }
        setVisited((v) => new Set(v).add(index));
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.response?.status === 409 && err.response.data?.status === "paused") {
          // Paused in another tab: show the paused screen with its frozen timer.
          setStatus("paused");
          const left = err.response.data.remainingSeconds;
          if (typeof left === "number") setTime(left);
          return;
        }
        if (err?.response?.status === 400) {
          // attempt already submitted (e.g. expired) — go straight to result
          navigate({ to: "/result/$attemptId", params: { attemptId } });
          return;
        }
        toast.error(err?.response?.data?.message ?? "Could not load question");
      })
      .finally(() => !cancelled && setLoadingQuestion(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId, index, status]);

  // Timer — driven by expiresAt from the start-attempt response. A 400 from
  // any test-attempt call is treated as authoritative and wins over the local
  // clock (the server may finalize slightly before/after our countdown hits 0).
  // Gated on status so pausing stops the interval outright — this is also
  // what keeps auto-submit-on-zero from ever firing while paused, since tick()
  // (and the `left === 0` check inside it) simply doesn't run.
  useEffect(() => {
    if (!expiresAt || status !== "in-progress") return;
    const tick = () => {
      const left = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setTime(left);
      if (left === 0) submit();
    };
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt, status]);

  const choose = async (optionIdx: number) => {
    if (!attemptId || !question || status === "paused") return;
    setSelected(optionIdx);
    setSaving(true);
    try {
      await testAttemptService.saveAnswer({ attemptId, questionId: question._id, selectedOption: optionIdx });
      setAnswered((a) => new Set(a).add(index));
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Could not save answer");
    } finally {
      setSaving(false);
    }
  };

  // There's no API to un-save an answer (save-answer only accepts a real
  // option index) — this clears the local selection so the UI reflects
  // "no answer" right now, but if the user leaves without picking a new
  // option, the previously saved answer will reappear on return since the
  // server still has it on file. Best-effort until a real clear endpoint exists.
  const clearResponse = () => {
    if (status === "paused") return;
    setSelected(null);
    setAnswered((a) => {
      const n = new Set(a);
      n.delete(index);
      return n;
    });
  };

  const toggleMark = () => {
    if (status === "paused") return;
    setMarked((m) => {
      const n = new Set(m);
      n.has(index) ? n.delete(index) : n.add(index);
      return n;
    });
  };

  const goto = (i: number) => {
    if (status === "paused") return;
    setIndex(Math.max(0, Math.min(totalQuestions - 1, i)));
  };

  const submitReport = async () => {
    if (!question || !reportReason.trim()) return;
    setReporting(true);
    try {
      await reportService.reportQuestion({ questionId: question._id, reason: reportReason });
      toast.success("Thanks - we'll take a look at this question.");
      setReportOpen(false);
      setReportReason("");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Could not submit report");
    } finally {
      setReporting(false);
    }
  };

  const submit = async () => {
    if (!attemptId || submitting || status === "paused") return;
    setSubmitting(true);
    try {
      await testAttemptService.submitTest(attemptId);
      // "Marked for review" only ever exists as local UI state — there's no
      // field for it anywhere in the backend (TestAttempt model or the
      // result response), so it's handed to the results page this one time
      // via sessionStorage. Only works right after this submit in the same
      // browser session; results loaded later/elsewhere show no review marks.
      try {
        sessionStorage.setItem(`marked-${attemptId}`, JSON.stringify([...marked]));
      } catch {
        // sessionStorage unavailable (e.g. private browsing) — non-critical
      }
      navigate({ to: "/result/$attemptId", params: { attemptId } });
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Could not submit test");
      setSubmitting(false);
    }
  };

  // The contract for pause/resume isn't nailed down to a wrapper shape yet —
  // unwrapItem handles the usual `{ success, data: {...} }` response, and the
  // `?? body` fallback covers the same top-level-fields-no-`data`-key shape
  // save-answer already uses, so either convention the backend ships with
  // still surfaces remainingSeconds/status correctly.
  const pause = async () => {
    if (!attemptId || pausing || status === "paused") return;
    setPausing(true);
    try {
      const body = await testAttemptService.pauseTest(attemptId);
      const payload = unwrapItem<any>(body) ?? body ?? {};
      // Local timer state only changes after the server confirms — if this
      // throws, none of the below runs and the live countdown just keeps going.
      setStatus("paused");
      if (typeof payload.remainingSeconds === "number") setTime(payload.remainingSeconds);
      toast.success("Test paused");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Could not pause the test");
    } finally {
      setPausing(false);
    }
  };

  const resume = async () => {
    if (!attemptId || resuming || status !== "paused") return;
    setResuming(true);
    try {
      const body = await testAttemptService.resumeTest(attemptId);
      const payload = unwrapItem<any>(body) ?? body ?? {};
      setStatus("in-progress");
      // Resume only hands back a point-in-time remainingSeconds, not a fresh
      // expiresAt — recompute the deadline locally so the existing
      // expiresAt-driven countdown effect can keep ticking against it unchanged.
      if (typeof payload.remainingSeconds === "number") {
        setExpiresAt(new Date(Date.now() + payload.remainingSeconds * 1000).toISOString());
      }
      toast.success("Test resumed");
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Could not resume the test");
    } finally {
      setResuming(false);
    }
  };

  if (starting) return <ExamStatus text="Preparing your test…" />;
  if (testNotVisible) {
    return (
      <div className="min-h-screen grid place-items-center p-8">
        <Card className="p-10 text-center max-w-md">
          <h1 className="text-xl font-display font-bold mb-2">Test Not Available</h1>
          <p className="text-sm text-muted-foreground">This test isn't published yet or is no longer active.</p>
        </Card>
      </div>
    );
  }
  if (!attemptId) return <ExamStatus text="Could not start this test." error />;
  const paused = status === "paused";
  if (!paused && loadingQuestion && !question) return <ExamStatus text="Loading question…" />;
  if (!paused && !question) return <ExamStatus text="No questions in this test." error />;

  const mins = time !== null ? Math.floor(time / 60) : 0;
  const secs = time !== null ? time % 60 : 0;

  // While paused nothing of the test is shown, only the frozen timer and a
  // way back in. (The server also refuses to send questions while paused.)
  if (paused) {
    return (
      <div className="min-h-screen bg-surface-muted">
        <header className="h-14 bg-background border-b border-border flex items-center px-4 lg:px-6 gap-4">
          <Logo size="h-7" />
          <div className="ml-auto flex items-center gap-2 px-3 py-1.5 rounded-md font-display font-bold tabular-nums bg-muted text-muted-foreground">
            <Clock className="h-4 w-4" />
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            <span className="text-[10px] font-normal ml-1">Paused</span>
          </div>
        </header>
        <div className="flex justify-center pt-16 lg:pt-24 px-4">
          <Card className="text-center p-8 max-w-sm shadow-lg">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-warning/10 grid place-items-center">
              <Pause className="h-7 w-7 text-warning" />
            </div>
            <h3 className="font-display font-bold text-lg mt-4">Test Paused</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Your timer is frozen at {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}. Questions are hidden
              until you resume.
            </p>
            <Button className="mt-5" onClick={resume} disabled={resuming}>
              {resuming ? (
                <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" />Resuming…</>
              ) : (
                <><Play className="h-4 w-4 mr-1.5" />Resume Test</>
              )}
            </Button>
          </Card>
        </div>
      </div>
    );
  }
  if (!question) return null;
  const answeredCount = answered.size;

  const cellStatus = (i: number) => {
    if (answered.has(i) && marked.has(i)) return "ans-mark";
    if (marked.has(i)) return "mark";
    if (answered.has(i)) return "ans";
    if (visited.has(i)) return "not-ans";
    return "not-vis";
  };

  // Tally directly off cellStatus (one bucket per question) rather than the
  // raw sets, so the legend counts never double-count a question that's both
  // answered and marked — they always add up to totalQuestions, matching the
  // grid 1:1.
  const statusCounts = { "not-vis": 0, "not-ans": 0, ans: 0, mark: 0, "ans-mark": 0 };
  for (let i = 0; i < totalQuestions; i++) statusCounts[cellStatus(i)]++;
  const cellClass: Record<string, string> = {
    ans: "bg-brand-green text-white",
    "not-ans": "bg-brand-coral text-white",
    mark: "bg-brand-violet text-white",
    "ans-mark": "bg-brand-violet text-white ring-2 ring-brand-green",
    "not-vis": "bg-muted text-foreground",
  };

  // Calm by default; the timer only turns red in the final five minutes.
  const lowTime = time !== null && time <= 300;
  const progressPct = totalQuestions ? (answeredCount / totalQuestions) * 100 : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 h-14 bg-card/90 backdrop-blur border-b border-border flex items-center px-4 lg:px-6 gap-3">
        <Logo size="h-7" />
        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            disabled={pausing || resuming}
            onClick={pause}
          >
            {pausing ? <Loader2 className="h-4 w-4 sm:mr-1.5 animate-spin" /> : <Pause className="h-4 w-4 sm:mr-1.5" />}
            <span className="hidden sm:inline">Pause</span>
          </Button>
          <div
            role="timer"
            aria-label="Time left"
            className={cn(
              "flex items-center gap-2 rounded-full px-3.5 py-1.5 font-display font-bold tabular-nums",
              lowTime ? "bg-destructive/10 text-destructive" : "bg-ink text-white",
            )}
          >
            <Clock className="h-4 w-4" />
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            <span className={cn("ml-0.5 hidden text-[10px] font-medium sm:inline", lowTime ? "text-destructive/70" : "text-white/60")}>left</span>
          </div>
          <Button size="sm" className="rounded-full" onClick={() => setConfirmOpen(true)}>
            Submit
          </Button>
        </div>
      </header>

      {/* Test summary bar — title/stats come from the real Test doc */}
      <div className="relative bg-card border-b border-border px-4 lg:px-6 py-3 flex items-center flex-wrap gap-4">
        <div className="absolute inset-x-0 bottom-0 h-0.5 bg-muted" aria-hidden>
          <div className="h-full bg-brand-green transition-[width] duration-300" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="flex items-center gap-2 min-w-0">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-8 w-8 rounded-md object-cover shrink-0" />
          ) : (
            <span className="h-8 w-8 rounded-md bg-primary/10 text-primary grid place-items-center shrink-0">
              <FileText className="h-4 w-4" />
            </span>
          )}
          <span className="font-display font-bold text-sm truncate min-w-0">{test?.title ?? "Mock Test"}</span>
          <span className="hidden md:inline shrink-0 rounded-full bg-brand-green/10 px-2 py-0.5 text-[11px] font-semibold text-[#0f8f5c] tabular-nums">
            {answeredCount}/{totalQuestions} answered
          </span>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground ml-auto flex-wrap">
          <span className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" /> {test?.totalQuestions ?? totalQuestions} Questions</span>
          <span className="flex items-center gap-1.5"><Award className="h-3.5 w-3.5" /> {test?.totalMarks ?? "-"} Marks</span>
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {test?.duration ?? "-"} Minutes</span>
          {test?.negativeMarking && (
            <span className="flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5" /> -{Number(test?.negativeMarksPerQuestion ?? 0).toFixed(2)} Negative</span>
          )}
        </div>
      </div>

      <div className="relative">
      {/* Phones and tablets: sections as a swipeable rail, so the question stays near the top */}
      {sections.length > 0 && (
        <div role="group" aria-label="Sections" className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-4 lg:hidden">
          {sectionBuckets.map((b, i) => {
            const active = i === activeSectionIdx;
            return (
              <button
                key={b.section._id ?? i}
                type="button"
                aria-pressed={active}
                onClick={() => gotoSection(i)}
                className={cn(
                  "inline-flex max-w-[80vw] shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors",
                  active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
                )}
              >
                <span className="min-w-0 truncate">{b.section.name}</span>
                <span className={cn("shrink-0 text-xs tabular-nums", active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {b.indices.filter((a) => answered.has(a)).length}/{b.indices.length}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {/* grid-cols-1 / minmax(0,…): without them long text stretches the column past the screen. */}
      <div className={cn("grid grid-cols-1 gap-4 p-4 lg:p-6", sections.length > 0 ? "lg:grid-cols-[220px_minmax(0,1fr)_320px]" : "lg:grid-cols-[minmax(0,1fr)_320px]")}>
        {sections.length > 0 && (
          <Card className="hidden p-4 h-fit rounded-2xl lg:order-first lg:sticky lg:top-20 lg:block">
            <h4 className="font-display font-bold text-sm mb-3">Sections</h4>
            <div className="space-y-1">
              {sectionBuckets.map((b, i) => {
                const count = b.indices.length;
                const ansInSection = b.indices.filter((a) => answered.has(a)).length;
                const active = i === activeSectionIdx;
                return (
                  <button
                    key={b.section._id ?? i}
                    onClick={() => gotoSection(i)}
                    className={cn(
                      "w-full flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm text-left transition-colors",
                      active ? "bg-primary-soft text-primary font-semibold" : "hover:bg-muted",
                    )}
                  >
                    <span className="truncate min-w-0">{b.section.name}</span>
                    <span className="text-xs text-muted-foreground shrink-0">{ansInSection}/{count}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        )}
        <Card className="p-5 md:p-7 rounded-2xl h-fit">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 mb-5 pb-4 border-b border-border">
            <span className="font-display font-semibold text-sm truncate min-w-0">
              {sections.length > 0 && activeSectionIdx >= 0 ? sectionBuckets[activeSectionIdx].section.name : `Question ${index + 1} of ${totalQuestions}`}
            </span>
            <div className="flex items-center gap-4 text-xs shrink-0 sm:gap-2">
              <button onClick={toggleMark} className="flex items-center gap-1 text-muted-foreground hover:text-primary">
                <Bookmark className={cn("h-4 w-4", marked.has(index) && "fill-primary text-primary")} />
                Mark for Review
              </button>
              <button onClick={() => setReportOpen(true)} className="flex items-center gap-1 text-muted-foreground hover:text-destructive">
                <Flag className="h-4 w-4" />
                Report Issue
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="rounded-lg bg-ink px-2.5 py-1 font-display text-sm font-bold text-white tabular-nums">Q{index + 1}</span>
            <span className="text-xs text-muted-foreground">
              +{question.marks} marks{question.negativeMarks ? ` · −${question.negativeMarks} negative` : ""}
            </span>
            {marked.has(index) && (
              <span className="rounded-full bg-brand-violet/10 px-2 py-0.5 text-[11px] font-semibold text-brand-violet">Marked for review</span>
            )}
          </div>
          <p className={cn("text-[17px] leading-8 text-foreground whitespace-pre-line wrap-anywhere", question.image ? "mb-4" : "mb-7")}>{question.questionText}</p>
          {question.image && (
            <QuestionImage key={question._id} src={resolveMediaUrl(question.image)} className="mb-7" />
          )}
          <RadioGroup value={selected !== null ? String(selected) : ""} onValueChange={(v) => choose(Number(v))} className="space-y-2.5">
            {question.options.map((o, i) => {
              const checked = selected === i;
              return (
                <Label
                  key={i}
                  className={cn(
                    "flex items-center gap-3.5 rounded-xl border-2 border-border px-4 py-3.5 cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50 text-[15px] font-normal leading-snug transition-colors hover:border-primary/40 hover:bg-primary-soft/40",
                    checked && "border-primary bg-primary-soft"
                  )}
                >
                  <RadioGroupItem value={String(i)} className="sr-only" />
                  <span
                    aria-hidden
                    className={cn(
                      "grid h-8 w-8 shrink-0 place-items-center rounded-lg border text-sm font-bold",
                      checked ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                    )}
                  >
                    {OPTION_LETTERS[i]}
                  </span>
                  <span className="min-w-0 flex-1 wrap-anywhere">
                    {o.text}
                    {o.image && (
                      <OptionImage
                        key={question._id}
                        src={resolveMediaUrl(o.image)}
                        letter={OPTION_LETTERS[i]}
                        className={o.text ? "mt-2" : undefined}
                      />
                    )}
                  </span>
                </Label>
              );
            })}
          </RadioGroup>
          <div className="mt-6 flex items-center justify-between flex-wrap gap-3">
            <Button variant="outline" className="rounded-full" onClick={() => goto(index - 1)} disabled={index === 0}>
              <ChevronLeft className="h-4 w-4 mr-1" />Previous
            </Button>
            {/* On phones: Previous and Next share a row, Clear Response sits below them */}
            <div className="order-last flex w-full items-center justify-center gap-3 sm:order-none sm:w-auto">
              {saving && <span className="text-xs text-muted-foreground">Saving…</span>}
              <Button variant="ghost" className="rounded-full" onClick={clearResponse} disabled={selected === null}>
                <RotateCcw className="h-4 w-4 mr-1.5" /> Clear Response
              </Button>
            </div>
            {index === totalQuestions - 1 ? (
              <Button className="rounded-full px-5" onClick={() => setConfirmOpen(true)}>
                Submit Test
              </Button>
            ) : (
              <Button className="rounded-full px-5" onClick={() => goto(index + 1)}>
                Save & Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </Card>

        <Card className="p-4 h-fit rounded-2xl lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <h4 className="font-display font-bold text-sm mb-3 text-primary border-b-2 border-primary inline-block pb-1.5">
            Questions
          </h4>
          {/* This card is always a narrow, fixed-width column (240px_1fr_320px
              at lg:, full-width stacked below it) — 3 columns never actually
              fit "Not Answered"/"Answered & Marked" here, so the grid caps at
              2 columns rather than bumping to 3 on wider viewports. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 auto-rows-fr items-stretch gap-x-4 gap-y-2 text-[11px] mb-4">
            <Legend color="bg-muted text-foreground" label="Not Visited" value={statusCounts["not-vis"]} />
            <Legend color="bg-brand-coral" label="Not Answered" value={statusCounts["not-ans"]} />
            <Legend color="bg-brand-green" label="Answered" value={statusCounts.ans} />
            <Legend color="bg-brand-violet" label="Marked for Review" value={statusCounts.mark} />
            <Legend color="bg-brand-violet ring-2 ring-brand-green ring-offset-1" label="Answered & Marked for Review" value={statusCounts["ans-mark"]} />
          </div>
          {sections.length > 0 && activeSectionIdx >= 0 && (
            <div className="text-xs font-semibold mb-2">{sectionBuckets[activeSectionIdx].section.name}</div>
          )}
          <div className="grid grid-cols-5 gap-2">
            {activeIndices.map((i) => (
              <button
                key={i}
                onClick={() => goto(i)}
                aria-label={`Question ${i + 1}`}
                aria-current={i === index ? "step" : undefined}
                className={cn(
                  "h-9 rounded-lg text-sm font-semibold tabular-nums transition-transform hover:scale-105",
                  cellClass[cellStatus(i)],
                  i === index && "ring-2 ring-ink ring-offset-2"
                )}
              >
                {i + 1}
              </button>
            ))}
          </div>

          {sections.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <h4 className="font-display font-bold text-sm mb-3">Quick Navigation</h4>
              <div className="grid grid-cols-[1fr_60px_50px] gap-2 text-[10px] text-muted-foreground font-semibold uppercase mb-1.5">
                <span>Section</span>
                <span>Progress</span>
                {/* Only the overall attempt has a server-enforced expiry — this
                    per-section value is the section's configured duration
                    shown as a static initial allotment, not a live countdown.
                    Confirm with backend before treating it as authoritative. */}
                <span className="text-right" title="Initial allotment from the section's duration field - not a live per-section timer">Time</span>
              </div>
              <div className="space-y-2">
                {sectionBuckets.map((b, i) => {
                  const count = b.indices.length;
                  const ansInSection = b.indices.filter((a) => answered.has(a)).length;
                  const pct = count ? Math.round((ansInSection / count) * 100) : 0;
                  return (
                    <button key={b.section._id ?? i} onClick={() => gotoSection(i)} className="w-full grid grid-cols-[1fr_60px_50px] gap-2 items-center text-left">
                      <span className="text-xs truncate min-w-0">{b.section.name}</span>
                      <span className="h-1.5 rounded-full bg-muted overflow-hidden">
                        <span className="block h-full bg-brand-green" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="text-[11px] text-muted-foreground text-right">{b.section.duration}:00</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-warning" />
              Submit Test?
            </DialogTitle>
            <DialogDescription>
              You have answered {answeredCount} of {totalQuestions} questions. Once submitted you cannot change your answers.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { v: statusCounts.ans + statusCounts["ans-mark"], l: "Answered", c: "text-[#0f8f5c] bg-brand-green/10" },
              { v: statusCounts.mark + statusCounts["ans-mark"], l: "Marked", c: "text-brand-violet bg-brand-violet/10" },
              { v: statusCounts["not-ans"] + statusCounts["not-vis"], l: "Unanswered", c: "text-brand-coral bg-brand-coral/10" },
            ].map((x) => (
              <div key={x.l} className={cn("rounded-xl py-3", x.c)}>
                <div className="font-display text-2xl font-extrabold tabular-nums">{x.v}</div>
                <div className="text-xs font-medium">{x.l}</div>
              </div>
            ))}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Continue Test
            </Button>
            <Button onClick={submit} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit Now"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report an Issue</DialogTitle>
            <DialogDescription>What's wrong with this question? (e.g. wrong answer, typo, unclear wording)</DialogDescription>
          </DialogHeader>
          <Textarea value={reportReason} onChange={(e) => setReportReason(e.target.value)} placeholder="Describe the issue…" rows={4} />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button onClick={submitReport} disabled={reporting || !reportReason.trim()}>
              {reporting ? "Submitting…" : "Submit Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="flex items-center gap-1.5 h-full min-w-0">
      <span
        className={cn(
          "inline-block h-5 w-5 shrink-0 rounded grid place-items-center text-white text-[10px] font-bold",
          color,
        )}
      >
        {value}
      </span>
      <span className="text-muted-foreground leading-tight">{label}</span>
    </div>
  );
}

function ExamStatus({ text, error }: { text: string; error?: boolean }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background p-8">
      <div className="text-center">
        {error ? (
          <AlertCircle className="mx-auto h-8 w-8 text-destructive" />
        ) : (
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
        )}
        <p className="mt-3 text-sm font-medium text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
