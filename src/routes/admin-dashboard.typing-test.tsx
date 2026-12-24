import { createFileRoute } from "@tanstack/react-router";
import { DataCard } from "@/components/admin/DataCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FormDrawer } from "@/components/admin/FormDrawer";
import { ImageField } from "@/components/admin/ImageField";
import { LoadingRows } from "@/components/admin/LoadingRows";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { AdminPager } from "@/components/admin/AdminPager";
import { TypingThumb } from "@/components/site/typing/TypingTestCard";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { unwrapList } from "@/lib/api-unwrap";
import { cn } from "@/lib/utils";
import { formatCount, type ApiError } from "@/lib/study-material";
import {
  DIFFICULTIES,
  LANGUAGES,
  LANGUAGE_LABELS,
  LAYOUTS_BY_LANGUAGE,
  LAYOUT_LABELS,
  formatDuration,
  type Difficulty,
  type Language,
  type Layout,
  type TypingTest,
} from "@/lib/typing/types";
import * as typingService from "@/services/typingService";
import * as categoryService from "@/services/categoryService";
import { UploadInfo } from "@/components/site/UploadInfo";

export const Route = createFileRoute("/admin-dashboard/typing-test")({
  component: AdminTypingPage,
});

const PAGE_SIZE = 20;
const ALL = "all";
const NONE = "none";
const MIN_WORDS = 20;

type FormState = {
  title: string;
  slug: string;
  description: string;
  instructions: string;
  category: string;
  examName: string;
  difficulty: Difficulty;
  language: Language;
  keyboardLayout: Layout;
  passage: string;
  durationMinutes: string;
  targetWpm: string;
  passAccuracy: string;
  allowBackspace: boolean;
  isActive: boolean;
  isFeatured: boolean;
};

const emptyForm: FormState = {
  title: "",
  slug: "",
  description: "",
  instructions: "",
  category: NONE,
  examName: "",
  difficulty: "medium",
  language: "en",
  keyboardLayout: "qwerty",
  passage: "",
  durationMinutes: "10",
  targetWpm: "25",
  passAccuracy: "90",
  allowBackspace: true,
  isActive: true,
  isFeatured: false,
};

const formFrom = (t: TypingTest): FormState => ({
  title: t.title ?? "",
  slug: t.slug ?? "",
  description: t.description ?? "",
  instructions: t.instructions ?? "",
  category: (typeof t.category === "string" ? t.category : t.category?._id) || NONE,
  examName: t.examName ?? "",
  difficulty: t.difficulty ?? "medium",
  language: t.language,
  keyboardLayout: t.keyboardLayout,
  passage: t.passage ?? "",
  durationMinutes: String(Math.round((t.durationSeconds / 60) * 10) / 10),
  targetWpm: String(t.targetWpm),
  passAccuracy: String(t.passAccuracy),
  allowBackspace: t.allowBackspace !== false,
  isActive: t.isActive !== false,
  isFeatured: !!t.isFeatured,
});

const errorMessage = (err: unknown, fallback: string) =>
  (err as ApiError)?.response?.data?.message ?? fallback;
const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

function AdminTypingPage() {
  useBreadcrumbs([{ label: "Typing Tests" }]);
  const qc = useQueryClient();

  const [qInput, setQInput] = useState("");
  const q = useDebouncedValue(qInput.trim(), 300);
  const [language, setLanguage] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);

  const params = {
    q: q || undefined,
    language: language === ALL ? undefined : language,
    status: status === ALL ? undefined : (status as "published" | "draft"),
    page,
    limit: PAGE_SIZE,
  };
  const { data, isLoading } = useQuery({
    queryKey: ["ad-typing", params],
    queryFn: () => typingService.adminListTypingTests(params),
    placeholderData: keepPreviousData,
  });
  const items = data?.data ?? [];

  const { data: catRes } = useQuery({
    queryKey: ["ad-categories"],
    queryFn: categoryService.getAdminCategories,
  });
  const categories = unwrapList<{ _id: string; name: string }>(catRes);

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["ad-typing"] });
    qc.invalidateQueries({ queryKey: ["public-typing-tests"] });
    qc.invalidateQueries({ queryKey: ["typing-test"] });
  };

  // ── Form drawer ──────────────────────────────────────────────────────────
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TypingTest | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [initialForm, setInitialForm] = useState<FormState>(emptyForm);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TypingTest | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const setLanguageField = (lang: Language) =>
    setForm((f) => ({
      ...f,
      language: lang,
      keyboardLayout: LAYOUTS_BY_LANGUAGE[lang].includes(f.keyboardLayout)
        ? f.keyboardLayout
        : LAYOUTS_BY_LANGUAGE[lang][0],
    }));

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setInitialForm(emptyForm);
    setThumbFile(null);
    setOpen(true);
  };
  // The list has no passage, so load the full test before editing.
  const openEdit = async (t: TypingTest) => {
    setLoadingId(t._id);
    try {
      const full = await typingService.adminGetTypingTest(t._id);
      const f = formFrom(full);
      setEditing(full);
      setForm(f);
      setInitialForm(f);
      setThumbFile(null);
      setOpen(true);
    } catch (err) {
      toast.error(errorMessage(err, "Could not load the test"));
    } finally {
      setLoadingId(null);
    }
  };

  const dirty = JSON.stringify(form) !== JSON.stringify(initialForm) || !!thumbFile;
  const words = countWords(form.passage);

  const saveMut = useMutation({
    mutationFn: () => {
      const payload: typingService.TypingAdminInput = {
        title: form.title.trim(),
        description: form.description,
        instructions: form.instructions,
        category: form.category === NONE ? "" : form.category,
        examName: form.examName.trim(),
        difficulty: form.difficulty,
        language: form.language,
        keyboardLayout: form.keyboardLayout,
        passage: form.passage.trim(),
        durationSeconds: Math.round(Number(form.durationMinutes) * 60),
        targetWpm: Number(form.targetWpm),
        passAccuracy: Number(form.passAccuracy),
        allowBackspace: form.allowBackspace,
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        typingThumbnail: thumbFile ?? undefined,
      };
      if (form.slug.trim() && form.slug.trim() !== editing?.slug) payload.slug = form.slug.trim();
      return editing
        ? typingService.updateTypingTest(editing._id, payload)
        : typingService.createTypingTest(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Typing test updated" : "Typing test created");
      invalidate();
      setOpen(false);
    },
    onError: (err) => toast.error(errorMessage(err, "Could not save the typing test")),
  });

  const submit = () => {
    if (!form.title.trim()) return toast.error("Title is required");
    if (words < MIN_WORDS) return toast.error(`The passage needs at least ${MIN_WORDS} words`);
    if (!LAYOUTS_BY_LANGUAGE[form.language].includes(form.keyboardLayout))
      return toast.error("Choose a keyboard layout for this language");
    const minutes = Number(form.durationMinutes);
    if (!(minutes >= 0.5 && minutes <= 60))
      return toast.error("Duration must be between 0.5 and 60 minutes");
    if (!(Number(form.targetWpm) >= 1 && Number(form.targetWpm) <= 200))
      return toast.error("Target WPM must be 1–200");
    if (!(Number(form.passAccuracy) >= 0 && Number(form.passAccuracy) <= 100))
      return toast.error("Pass accuracy must be 0–100");
    saveMut.mutate();
  };

  const toggleMut = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: typingService.TypingAdminInput }) =>
      typingService.updateTypingTest(id, patch),
    onSuccess: invalidate,
    onError: (err) => toast.error(errorMessage(err, "Could not update the typing test")),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => typingService.deleteTypingTest(id),
    onSuccess: () => {
      toast.success("Typing test deleted");
      invalidate();
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(errorMessage(err, "Could not delete the typing test")),
  });

  return (
    <div>
      <PageHeader
        title="Typing Tests"
        description={
          <>
            Passages shown on the public /typing page{data ? ` · ${data.total} total` : ""}. Starter
            tests can be added from Scripts → “Add starter typing tests”.
          </>
        }
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1.5 h-4 w-4" /> New typing test
          </Button>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search typing tests…"
          value={qInput}
          onChange={(e) => {
            setQInput(e.target.value);
            setPage(1);
          }}
          className="max-w-xs"
        />
        <Select
          value={language}
          onValueChange={(v) => {
            setLanguage(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All languages</SelectItem>
            {LANGUAGES.map((l) => (
              <SelectItem key={l} value={l}>
                {LANGUAGE_LABELS[l]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16" />
              <TableHead className="min-w-[220px]">Title</TableHead>
              <TableHead>Language / keyboard</TableHead>
              <TableHead>Exam</TableHead>
              <TableHead>Time / target</TableHead>
              <TableHead>Published</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead className="text-right">Attempts</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <LoadingRows colSpan={9} />
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-10 text-center text-sm text-muted-foreground">
                  No typing tests yet. Click “New typing test”, or run “Add starter typing tests” on
                  the Scripts page.
                </TableCell>
              </TableRow>
            ) : (
              items.map((t) => (
                <TableRow key={t._id}>
                  <TableCell>
                    <TypingThumb test={t} className="h-9 w-12 rounded [&_span]:text-lg" />
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <div className="line-clamp-1 font-medium" title={t.title} lang={t.language}>
                      {t.title}
                    </div>
                    <div className="line-clamp-1 text-xs text-muted-foreground">
                      /{t.slug} · {t.wordCount} words
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {LANGUAGE_LABELS[t.language]}
                    <div className="text-xs text-muted-foreground">
                      {LAYOUT_LABELS[t.keyboardLayout]}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[10rem] truncate text-sm">
                    {t.examName || "-"}
                  </TableCell>
                  <TableCell className="text-sm">
                    {formatDuration(t.durationSeconds)}
                    <div className="text-xs text-muted-foreground">
                      {t.targetWpm} WPM · {t.passAccuracy}%
                    </div>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={t.isActive !== false}
                      onCheckedChange={(v) => toggleMut.mutate({ id: t._id, patch: { isActive: v } })}
                      aria-label="Published"
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      aria-label={t.isFeatured ? "Unfeature" : "Feature"}
                      onClick={() =>
                        toggleMut.mutate({ id: t._id, patch: { isFeatured: !t.isFeatured } })
                      }
                    >
                      <Star
                        className={cn(
                          "h-4 w-4",
                          t.isFeatured ? "fill-amber-400 text-amber-500" : "text-muted-foreground",
                        )}
                      />
                    </Button>
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {formatCount(t.attemptCount)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        asChild
                        aria-label="Open public page"
                      >
                        <a
                          href={`/typing-test/${encodeURIComponent(t.slug)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => openEdit(t)}
                        disabled={loadingId === t._id}
                        aria-label="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-destructive"
                        onClick={() => setDeleteTarget(t)}
                        aria-label="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </DataCard>
      <AdminPager page={page} totalPages={data?.pages ?? 1} onPageChange={setPage} />

      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit typing test" : "New typing test"}
        description="The passage, language and keyboard layout candidates will type with."
        dirty={dirty}
        onSubmit={submit}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveMut.isPending}>
              {saveMut.isPending ? "Saving…" : editing ? "Save changes" : "Create"}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <Label htmlFor="ty-title">Title *</Label>
          <Input
            id="ty-title"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            lang={form.language}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ty-slug">URL slug</Label>
          <Input
            id="ty-slug"
            value={form.slug}
            onChange={(e) => set("slug", e.target.value)}
            placeholder="Auto-generated from the title"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Language *</Label>
            <Select value={form.language} onValueChange={(v) => setLanguageField(v as Language)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l} value={l}>
                    {LANGUAGE_LABELS[l]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Keyboard layout *</Label>
            <Select
              value={form.keyboardLayout}
              onValueChange={(v) => set("keyboardLayout", v as Layout)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LAYOUTS_BY_LANGUAGE[form.language].map((l) => (
                  <SelectItem key={l} value={l}>
                    {LAYOUT_LABELS[l]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {form.keyboardLayout === "own" && (
          <p className="-mt-2 text-xs text-muted-foreground">
            “Own keyboard”: candidates type with their own Hindi/Bengali input (works on phones
            too).
          </p>
        )}

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="ty-passage">Passage *</Label>
            <span
              className={cn(
                "text-xs",
                words < MIN_WORDS ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {words} words · {Array.from(form.passage.trim()).length} characters
            </span>
          </div>
          <Textarea
            id="ty-passage"
            rows={10}
            lang={form.language}
            value={form.passage}
            onChange={(e) => set("passage", e.target.value)}
            placeholder="Paste or type the passage. Words are separated by spaces."
            className="text-base leading-relaxed"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="ty-duration">Duration (minutes)</Label>
            <Input
              id="ty-duration"
              type="number"
              min={0.5}
              max={60}
              step={0.5}
              value={form.durationMinutes}
              onChange={(e) => set("durationMinutes", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ty-target">Target net WPM</Label>
            <Input
              id="ty-target"
              type="number"
              min={1}
              max={200}
              value={form.targetWpm}
              onChange={(e) => set("targetWpm", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ty-accuracy">Pass accuracy (%)</Label>
            <Input
              id="ty-accuracy"
              type="number"
              min={0}
              max={100}
              value={form.passAccuracy}
              onChange={(e) => set("passAccuracy", e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="ty-exam">Exam name</Label>
            <Input
              id="ty-exam"
              value={form.examName}
              onChange={(e) => set("examName", e.target.value)}
              placeholder="e.g. SSC CHSL"
            />
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={form.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>None</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Difficulty</Label>
            <Select
              value={form.difficulty}
              onValueChange={(v) => set("difficulty", v as Difficulty)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DIFFICULTIES.map((d) => (
                  <SelectItem key={d} value={d} className="capitalize">
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ty-description">Description</Label>
          <Textarea
            id="ty-description"
            rows={3}
            lang={form.language}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ty-instructions">Extra instructions</Label>
          <Textarea
            id="ty-instructions"
            rows={3}
            value={form.instructions}
            onChange={(e) => set("instructions", e.target.value)}
            placeholder="Optional - shown under the rules on the test page"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1">
            <Label>Thumbnail (optional)</Label>
            <UploadInfo spec="typingThumbnail" />
          </div>
          <ImageField
            currentUrl={editing?.thumbnail || undefined}
            file={thumbFile}
            onFileChange={setThumbFile}
          />
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={form.allowBackspace}
              onCheckedChange={(v) => set("allowBackspace", v)}
            />{" "}
            Allow Backspace
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={form.isActive} onCheckedChange={(v) => set("isActive", v)} /> Published
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={form.isFeatured} onCheckedChange={(v) => set("isFeatured", v)} />{" "}
            Featured
          </label>
        </div>
      </FormDrawer>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget._id)}
        isPending={deleteMut.isPending}
        itemLabel={deleteTarget?.title}
        description="Deletes the test and all its attempts (including leaderboard entries)."
      />
    </div>
  );
}
