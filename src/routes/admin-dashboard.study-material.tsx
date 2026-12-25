import { createFileRoute } from "@tanstack/react-router";
import { DataCard } from "@/components/admin/DataCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { FileText, MoreHorizontal, Star, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { StatusBadge } from "@/components/admin/StatusBadge";
import { AdminPager } from "@/components/admin/AdminPager";
import { StudyMaterialThumbnail } from "@/components/site/study-material/StudyMaterialThumbnail";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { unwrapList } from "@/lib/api-unwrap";
import { cn } from "@/lib/utils";
import {
  PDF_CONTENT_TYPES,
  PDF_LANGUAGES,
  contentTypeLabel,
  formatBytes,
  formatCount,
  languageLabel,
  type ApiError,
  type PdfItem,
} from "@/lib/study-material";
import * as studyMaterialService from "@/services/studyMaterialService";
import * as categoryService from "@/services/categoryService";
import { UploadInfo } from "@/components/site/UploadInfo";

export const Route = createFileRoute("/admin-dashboard/study-material")({
  component: AdminPdfsPage,
});

const PAGE_SIZE = 20;
const MAX_BYTES = 20 * 1024 * 1024;
const ALL = "all";

type FormState = {
  title: string;
  slug: string;
  description: string;
  category: string;
  subCategory: string;
  contentType: string;
  language: string;
  year: string;
  tags: string;
  isActive: boolean;
  isFeatured: boolean;
};

const emptyForm: FormState = {
  title: "",
  slug: "",
  description: "",
  category: "",
  subCategory: "",
  contentType: "pyq",
  language: "en",
  year: String(new Date().getFullYear()),
  tags: "",
  isActive: true,
  isFeatured: false,
};

const formFrom = (p: PdfItem): FormState => ({
  title: p.title ?? "",
  slug: p.slug ?? "",
  description: p.description ?? "",
  category: p.category?._id ?? "",
  subCategory: p.subCategory ?? "",
  contentType: p.contentType ?? "other",
  language: p.language ?? "en",
  year: p.year ? String(p.year) : "",
  tags: (p.tags ?? []).join(", "),
  isActive: p.isActive !== false,
  isFeatured: !!p.isFeatured,
});

const errorMessage = (err: unknown, fallback: string) =>
  (err as ApiError)?.response?.data?.message ?? fallback;

function AdminPdfsPage() {
  useBreadcrumbs([{ label: "Study Material" }]);
  const qc = useQueryClient();

  // ── List filters ─────────────────────────────────────────────────────────
  const [qInput, setQInput] = useState("");
  const q = useDebouncedValue(qInput.trim(), 300);
  const [category, setCategory] = useState(ALL);
  const [language, setLanguage] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);

  const params = {
    q: q || undefined,
    category: category === ALL ? undefined : category,
    language: language === ALL ? undefined : language,
    status: status === ALL ? undefined : (status as "published" | "draft" | "archived"),
    page,
    limit: PAGE_SIZE,
  };
  const { data, isLoading, isPlaceholderData } = useQuery({
    queryKey: ["ad-pdfs", params],
    queryFn: () => studyMaterialService.adminListPdfs(params),
    placeholderData: keepPreviousData,
  });
  const items = data?.data ?? [];
  const totalPages = data?.pages ?? 1;
  // Archiving the last item on the last page leaves us past the end: step back.
  useEffect(() => {
    if (data && !isPlaceholderData && page > totalPages) setPage(totalPages);
  }, [data, isPlaceholderData, page, totalPages]);

  const { data: catRes } = useQuery({
    queryKey: ["ad-categories"],
    queryFn: categoryService.getAdminCategories,
  });
  const categories = unwrapList<{ _id: string; name: string }>(catRes);

  const { data: subRes } = useQuery({
    queryKey: ["ad-pdf-subcats"],
    queryFn: studyMaterialService.adminListSubCategories,
  });
  const subCategories = subRes?.data ?? [];

  const resetPageAnd =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["ad-pdfs"] });
    qc.invalidateQueries({ queryKey: ["ad-pdf-subcats"] });
    qc.invalidateQueries({ queryKey: ["public-pdfs"] });
    qc.invalidateQueries({ queryKey: ["public-pdf"] });
  };

  // ── Form drawer ──────────────────────────────────────────────────────────
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PdfItem | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [initialForm, setInitialForm] = useState<FormState>(emptyForm);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [archiveTarget, setArchiveTarget] = useState<PdfItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PdfItem | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setInitialForm(emptyForm);
    setPdfFile(null);
    setThumbFile(null);
    setOpen(true);
  };
  const openEdit = (p: PdfItem) => {
    const f = formFrom(p);
    setEditing(p);
    setForm(f);
    setInitialForm(f);
    setPdfFile(null);
    setThumbFile(null);
    setOpen(true);
  };

  const pickFile = (f: File | undefined | null) => {
    if (!f) return;
    if (f.type !== "application/pdf") return toast.error("Please choose a PDF file");
    if (f.size > MAX_BYTES) return toast.error("File too large (max 20 MB)");
    setPdfFile(f);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    pickFile(e.dataTransfer.files?.[0]);
  };

  const dirty = JSON.stringify(form) !== JSON.stringify(initialForm) || !!pdfFile || !!thumbFile;

  const saveMut = useMutation({
    mutationFn: () => {
      const payload: studyMaterialService.PdfAdminInput = {
        title: form.title.trim(),
        description: form.description,
        category: form.category,
        subCategory: form.subCategory.trim(),
        contentType: form.contentType,
        language: form.language,
        year: form.year ? Number(form.year) : "",
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        pdfFile: pdfFile ?? undefined,
        pdfThumbnail: thumbFile ?? undefined,
      };
      // Only send a slug when the admin typed/changed one; the server builds it otherwise.
      if (form.slug.trim() && form.slug.trim() !== editing?.slug) payload.slug = form.slug.trim();
      return editing ? studyMaterialService.updatePdf(editing._id, payload) : studyMaterialService.createPdf(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Study material updated" : "Study material uploaded");
      invalidate();
      setOpen(false);
    },
    onError: (err) => toast.error(errorMessage(err, "Could not save study material")),
  });

  const submit = () => {
    if (!form.title.trim()) return toast.error("Title is required");
    if (!form.category) return toast.error("Category is required");
    if (!editing && !pdfFile) return toast.error("Choose a PDF file to upload");
    saveMut.mutate();
  };

  const toggleMut = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: studyMaterialService.PdfAdminInput }) =>
      studyMaterialService.updatePdf(id, patch),
    onSuccess: invalidate,
    onError: (err) => toast.error(errorMessage(err, "Could not update study material")),
  });

  const archive = useMutation({
    mutationFn: (id: string) => studyMaterialService.archivePdf(id),
    onSuccess: () => {
      toast.success("Study material archived");
      invalidate();
      setArchiveTarget(null);
    },
    onError: (err) => toast.error(errorMessage(err, "Could not archive study material")),
  });
  const restore = useMutation({
    mutationFn: (id: string) => studyMaterialService.restorePdf(id),
    onSuccess: () => {
      toast.success("Study material restored - it stays a draft until you publish it");
      invalidate();
    },
    onError: (err) => toast.error(errorMessage(err, "Could not restore study material")),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => studyMaterialService.deletePdf(id),
    onSuccess: () => {
      toast.success("Study material permanently deleted");
      invalidate();
      setDeleteTarget(null);
    },
    onError: (err) => toast.error(errorMessage(err, "Could not delete study material")),
  });

  return (
    <div>
      <PageHeader
        title="Study Material"
        description={`Study materials shown on the public /study-material page${data ? ` · ${data.total} total` : ""}`}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Upload className="mr-1.5 h-4 w-4" /> Upload Study Material
          </Button>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input
          placeholder="Search study material…"
          value={qInput}
          onChange={(e) => {
            setQInput(e.target.value);
            setPage(1);
          }}
          className="max-w-xs"
        />
        <Select value={category} onValueChange={resetPageAnd(setCategory)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c._id} value={c._id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={language} onValueChange={resetPageAnd(setLanguage)}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All languages</SelectItem>
            {PDF_LANGUAGES.map((l) => (
              <SelectItem key={l.value} value={l.value}>
                {l.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={resetPageAnd(setStatus)}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataCard>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16" />
              <TableHead className="min-w-[220px]">Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Language</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Published</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead className="text-right">Views / Downloads</TableHead>
              <TableHead className="w-10">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <LoadingRows colSpan={9} />
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-10 text-center text-sm text-muted-foreground">
                  {status === "archived"
                    ? "No archived study material."
                    : q || category !== ALL || language !== ALL || status !== ALL
                      ? "No study material matches these filters."
                      : "No study material yet. Click “Upload Study Material” to add one."}
                </TableCell>
              </TableRow>
            ) : (
              items.map((p) => (
                <TableRow key={p._id} className={cn(p.isArchived && "opacity-60")}>
                  <TableCell>
                    <StudyMaterialThumbnail
                      thumbnail={p.thumbnail}
                      title={p.title}
                      compact
                      className="h-9 w-12 rounded"
                    />
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <div className="line-clamp-1 font-medium" title={p.title}>
                      {p.title}
                    </div>
                    <div className="line-clamp-1 text-xs text-muted-foreground">/{p.slug}</div>
                  </TableCell>
                  <TableCell className="text-sm">
                    {p.category?.name ?? "-"}
                    {p.subCategory && (
                      <div className="text-xs text-muted-foreground">{p.subCategory}</div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">{languageLabel(p.language)}</TableCell>
                  <TableCell className="text-sm">{contentTypeLabel(p.contentType)}</TableCell>
                  <TableCell>
                    {p.isArchived ? (
                      <StatusBadge tone="neutral">Archived</StatusBadge>
                    ) : (
                      <Switch
                        checked={p.isActive !== false}
                        onCheckedChange={(v) =>
                          toggleMut.mutate({ id: p._id, patch: { isActive: v } })
                        }
                        aria-label="Published"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      aria-label={p.isFeatured ? "Unfeature" : "Feature"}
                      onClick={() =>
                        toggleMut.mutate({ id: p._id, patch: { isFeatured: !p.isFeatured } })
                      }
                    >
                      <Star
                        className={cn(
                          "h-4 w-4",
                          p.isFeatured ? "fill-amber-400 text-amber-500" : "text-muted-foreground",
                        )}
                      />
                    </Button>
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">
                    {formatCount(p.views)} / {formatCount(p.downloads)}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Actions for ${p.title}`}>
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openEdit(p)}>Edit</DropdownMenuItem>
                        {p.isActive !== false && (
                          <DropdownMenuItem asChild>
                            <a
                              href={`/study-material/${encodeURIComponent(p.slug)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Open public page
                            </a>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        {p.isArchived ? (
                          <DropdownMenuItem onSelect={() => restore.mutate(p._id)}>
                            Restore
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onSelect={() => setArchiveTarget(p)}
                          >
                            Archive
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onSelect={() => setDeleteTarget(p)}
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </DataCard>
      <AdminPager page={page} totalPages={totalPages} onPageChange={setPage} />

      <FormDrawer
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Edit Study Material" : "Upload Study Material"}
        description={
          editing
            ? "Update details or replace the file."
            : "Upload a PDF (max 20 MB) and describe it."
        }
        dirty={dirty}
        onSubmit={submit}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveMut.isPending}>
              {saveMut.isPending
                ? pdfFile
                  ? "Uploading…"
                  : "Saving…"
                : editing
                  ? "Save changes"
                  : "Upload"}
            </Button>
          </>
        }
      >
        <div className="space-y-2">
          <Label>PDF file{editing ? "" : " *"}</Label>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={cn(
              "flex w-full flex-col items-center gap-1.5 rounded-lg border-2 border-dashed p-5 text-center text-sm transition-colors",
              dragOver ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
            )}
          >
            <FileText className="h-6 w-6 text-primary" />
            {pdfFile ? (
              <>
                <span className="font-medium">{pdfFile.name}</span>
                <span className="text-xs text-muted-foreground">
                  {formatBytes(pdfFile.size)} · click to change
                </span>
              </>
            ) : editing ? (
              <>
                <span className="font-medium">{editing.file.originalName || "Current file"}</span>
                <span className="text-xs text-muted-foreground">
                  {formatBytes(editing.file.size)}
                  {editing.file.pages ? ` · ${editing.file.pages} pages` : ""} · drop or click to
                  replace
                </span>
              </>
            ) : (
              <>
                <span className="font-medium">Drop a PDF here or click to choose</span>
                <span className="text-xs text-muted-foreground">PDF only, up to 20 MB</span>
              </>
            )}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1">
            <Label>Thumbnail (optional)</Label>
            <UploadInfo spec="pdfThumbnail" />
          </div>
          <ImageField
            currentUrl={editing?.thumbnail || undefined}
            file={thumbFile}
            onFileChange={setThumbFile}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pdf-title">Title *</Label>
          <Input id="pdf-title" value={form.title} onChange={(e) => set("title", e.target.value)} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pdf-slug">URL slug</Label>
          <Input
            id="pdf-slug"
            value={form.slug}
            onChange={(e) => set("slug", e.target.value)}
            placeholder="Auto-generated from the title"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="pdf-description">Description</Label>
          <Textarea
            id="pdf-description"
            rows={5}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Category *</Label>
            <Select value={form.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger>
                <SelectValue placeholder="Choose category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c._id} value={c._id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pdf-subcat">Sub-category / exam</Label>
            <Input
              id="pdf-subcat"
              list="pdf-subcats"
              value={form.subCategory}
              onChange={(e) => set("subCategory", e.target.value)}
              placeholder="e.g. KP Constable"
            />
            <datalist id="pdf-subcats">
              {subCategories.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div className="space-y-2">
            <Label>Content type</Label>
            <Select value={form.contentType} onValueChange={(v) => set("contentType", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PDF_CONTENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Language</Label>
            <Select value={form.language} onValueChange={(v) => set("language", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PDF_LANGUAGES.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pdf-year">Year</Label>
            <Input
              id="pdf-year"
              type="number"
              min={1990}
              max={2100}
              value={form.year}
              onChange={(e) => set("year", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pdf-tags">Tags</Label>
            <Input
              id="pdf-tags"
              value={form.tags}
              onChange={(e) => set("tags", e.target.value)}
              placeholder="Comma separated"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm">
            <Switch
              checked={form.isActive}
              disabled={editing?.isArchived}
              onCheckedChange={(v) => set("isActive", v)}
            />{" "}
            Published{editing?.isArchived && " (restore it first)"}
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={form.isFeatured} onCheckedChange={(v) => set("isFeatured", v)} />{" "}
            Featured
          </label>
        </div>
      </FormDrawer>

      <ConfirmDeleteDialog
        mode="archive"
        open={!!archiveTarget}
        onOpenChange={(o) => !o && setArchiveTarget(null)}
        itemLabel={`"${archiveTarget?.title ?? ""}"`}
        isPending={archive.isPending}
        onConfirm={() => archiveTarget && archive.mutate(archiveTarget._id)}
      />
      <ConfirmDeleteDialog
        confirmLabel="Delete permanently"
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget._id)}
        isPending={deleteMut.isPending}
        description={`Permanently delete "${deleteTarget?.title ?? ""}", its PDF file and its thumbnail? This can't be undone.`}
      />
    </div>
  );
}
