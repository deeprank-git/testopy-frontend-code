import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { MoreHorizontal, Newspaper, Plus } from "lucide-react";
import { toast } from "sonner";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DataCard, SearchInput } from "@/components/admin/DataCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { FilterChips } from "@/components/admin/FilterChips";
import { FormDrawer } from "@/components/admin/FormDrawer";
import { ImageField } from "@/components/admin/ImageField";
import { LoadingRows, TableMessageRow } from "@/components/admin/LoadingRows";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { PermanentDeleteDialog } from "@/components/admin/PermanentDeleteDialog";
import { AdminPager } from "@/components/admin/AdminPager";
import { PublishBadge } from "@/components/admin/StatusBadge";
import { ArticleImage } from "@/components/site/ArticleImage";
import { resolveCurrentAffairsImageUrl } from "@/services/mediaService";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { apiError } from "@/lib/admin/ui-helpers";
import { cn } from "@/lib/utils";
import * as currentAffairsService from "@/services/currentAffairsService";
import { UploadInfo } from "@/components/site/UploadInfo";

export const Route = createFileRoute("/admin-dashboard/current-affairs")({
  component: CurrentAffairsPage,
});

type Article = {
  _id: string;
  title: string;
  summary?: string;
  content?: string;
  date: string;
  category?: string;
  tags?: string[];
  image?: string;
  isPublished?: boolean;
  isActive?: boolean;
  views?: number;
};
type ArticlesRes = { data?: Article[]; total?: number; pages?: number };
type StatusFilter = "all" | "published" | "draft" | "archived";

const PAGE_SIZE = 20;

const emptyForm = () => ({
  title: "",
  summary: "",
  content: "",
  date: new Date().toISOString().slice(0, 10),
  category: "",
  tags: "",
  isPublished: false,
});
type Form = ReturnType<typeof emptyForm>;

const formFrom = (c: Article): Form => ({
  title: c.title ?? "",
  summary: c.summary ?? "",
  content: c.content ?? "",
  date: c.date ? new Date(c.date).toISOString().slice(0, 10) : emptyForm().date,
  category: c.category ?? "",
  tags: (c.tags ?? []).join(", "),
  isPublished: !!c.isPublished,
});

function CurrentAffairsPage() {
  useBreadcrumbs([{ label: "Current Affairs" }]);
  const qc = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const search = useDebouncedValue(searchInput.trim(), 300);
  const [page, setPage] = useState(1);

  // Paged and searched on the server, so every article stays reachable
  // however many the daily import adds.
  const listQuery = useQuery({
    queryKey: ["ad-current-affairs", statusFilter, search, page],
    queryFn: () =>
      currentAffairsService.getCurrentAffairs({
        page,
        limit: PAGE_SIZE,
        isActive: statusFilter !== "archived",
        ...(statusFilter === "published" || statusFilter === "draft"
          ? { isPublished: statusFilter === "published" }
          : {}),
        ...(search ? { q: search } : {}),
      }) as Promise<ArticlesRes>,
    placeholderData: keepPreviousData,
  });
  const items = listQuery.data?.data ?? [];
  const total = listQuery.data?.total ?? 0;
  const totalPages = listQuery.data?.pages ?? 1;
  // Archiving the last article on the last page leaves us past the end: step back.
  useEffect(() => {
    if (!listQuery.isPlaceholderData && page > totalPages) setPage(totalPages);
  }, [listQuery.isPlaceholderData, page, totalPages]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Article | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [initial, setInitial] = useState<Form>(emptyForm);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Article | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || !!imageFile;

  const openCreate = () => {
    const f = emptyForm();
    setEditing(null);
    setForm(f);
    setInitial(f);
    setImageFile(null);
    setDrawerOpen(true);
  };
  const openEdit = (c: Article) => {
    const f = formFrom(c);
    setEditing(c);
    setForm(f);
    setInitial(f);
    setImageFile(null);
    setDrawerOpen(true);
  };
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["ad-current-affairs"] });
    qc.invalidateQueries({ queryKey: ["admin", "analytics-overview"] });
  };

  const saveMut = useMutation({
    mutationFn: () => {
      const payload: currentAffairsService.CurrentAffairInput = {
        ...form,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        image: imageFile ?? undefined,
      };
      return editing
        ? currentAffairsService.updateCurrentAffair(editing._id, payload)
        : currentAffairsService.createCurrentAffair(payload);
    },
    onSuccess: () => {
      toast.success(editing ? "Article updated" : "Article created");
      invalidate();
      setDrawerOpen(false);
    },
    onError: (err) => toast.error(apiError(err, "Could not save article")),
  });

  const archive = useMutation({
    mutationFn: (id: string) => currentAffairsService.archiveCurrentAffair(id),
    onSuccess: () => {
      toast.success("Article archived");
      invalidate();
      setArchiveTarget(null);
    },
    onError: (err) => toast.error(apiError(err, "Could not archive article")),
  });
  const restore = useMutation({
    mutationFn: (id: string) => currentAffairsService.restoreCurrentAffair(id),
    onSuccess: () => {
      toast.success("Article restored - it stays a draft until you publish it");
      invalidate();
    },
    onError: (err) => toast.error(apiError(err, "Could not restore article")),
  });

  const canSave = !saveMut.isPending && !!form.title.trim() && !!form.content.trim();

  return (
    <div>
      <PageHeader
        title="Current Affairs"
        description="Articles shown on the Current Affairs pages."
        meta={listQuery.isSuccess ? <span>{total.toLocaleString()} articles</span> : undefined}
        actions={
          <Button onClick={openCreate}>
            <Plus className="size-4" /> New article
          </Button>
        }
      />

      <DataCard
        toolbar={
          <>
            <FilterChips<StatusFilter>
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All" },
                { value: "published", label: "Published" },
                { value: "draft", label: "Drafts" },
                { value: "archived", label: "Archived" },
              ]}
            />
            <SearchInput
              value={searchInput}
              onChange={(v) => {
                setSearchInput(v);
                setPage(1);
              }}
              placeholder="Search articles…"
              className="sm:w-72"
            />
          </>
        }
        footer={
          totalPages > 1 ? (
            <AdminPager page={page} totalPages={totalPages} onPageChange={setPage} />
          ) : undefined
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[280px]">Article</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-10">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {listQuery.isLoading && <LoadingRows colSpan={6} />}
            {!listQuery.isLoading &&
              !listQuery.isError &&
              items.map((c) => {
                const active = c.isActive !== false;
                return (
                  <TableRow key={c._id} className={cn(!active && "opacity-60")}>
                    <TableCell className="max-w-[420px]">
                      <div className="flex items-center gap-3">
                        {c.image ? (
                          <ArticleImage
                            image={c.image}
                            alt=""
                            className="h-10 w-14 shrink-0 rounded-md border border-border"
                          />
                        ) : (
                          <span className="grid h-10 w-14 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                            <Newspaper className="h-4 w-4" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-medium">{c.title}</div>
                          {c.summary && (
                            <div className="truncate text-xs text-muted-foreground">{c.summary}</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{c.category || "-"}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {new Date(c.date).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="tabular-nums">{(c.views ?? 0).toLocaleString()}</TableCell>
                    <TableCell>
                      <PublishBadge isActive={active} isPublished={c.isPublished} />
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Actions for ${c.title}`}>
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => openEdit(c)}>Edit</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          {active ? (
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onSelect={() => setArchiveTarget(c)}
                            >
                              Archive
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onSelect={() => restore.mutate(c._id)}>
                              Restore
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onSelect={() => setDeleteTarget(c)}
                          >
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            {!listQuery.isLoading && (listQuery.isError || items.length === 0) && (
              <TableMessageRow
                colSpan={6}
                isError={listQuery.isError}
                onRetry={() => listQuery.refetch()}
                search={search}
                noun="articles"
              />
            )}
          </TableBody>
        </Table>
      </DataCard>

      <FormDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title={editing ? "Edit article" : "New article"}
        description="Published articles appear on the Current Affairs pages."
        dirty={dirty}
        onSubmit={() => canSave && saveMut.mutate()}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!canSave}>
              {saveMut.isPending ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ca-title">Title</Label>
            <Input id="ca-title" value={form.title} onChange={(e) => set("title", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ca-summary">Summary</Label>
            <Textarea id="ca-summary" value={form.summary} onChange={(e) => set("summary", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ca-content">Content</Label>
            <Textarea
              id="ca-content"
              rows={10}
              value={form.content}
              onChange={(e) => set("content", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="ca-date">Date</Label>
              <Input id="ca-date" type="date" value={form.date} onChange={(e) => set("date", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ca-category">Category</Label>
              <Input
                id="ca-category"
                value={form.category}
                onChange={(e) => set("category", e.target.value)}
                placeholder="e.g. Polity"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ca-tags">Tags (comma-separated)</Label>
            <Input id="ca-tags" value={form.tags} onChange={(e) => set("tags", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-1">
              <Label>Image</Label>
              <UploadInfo spec="currentAffairsImage" />
            </div>
            <ImageField
              currentUrl={editing?.image}
              file={imageFile}
              onFileChange={setImageFile}
              resolveUrl={resolveCurrentAffairsImageUrl}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
            <div>
              <Label htmlFor="ca-published">Published</Label>
              <p className="text-xs text-muted-foreground">Drafts are only visible to admins.</p>
            </div>
            <Switch
              id="ca-published"
              checked={form.isPublished}
              onCheckedChange={(v) => set("isPublished", v)}
            />
          </div>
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
      <PermanentDeleteDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        what="Article"
        description={`Permanently delete "${deleteTarget?.title ?? ""}"? This can't be undone.`}
        remove={currentAffairsService.permanentDeleteCurrentAffair}
      />
    </div>
  );
}
