import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { unwrapItem, unwrapList } from "@/lib/api-unwrap";
import * as pageService from "@/services/pageService";
import { getSettings } from "@/services/settingService";
import { LoadingRows } from "@/components/admin/LoadingRows";
import { ConfirmDeleteDialog } from "@/components/admin/ConfirmDeleteDialog";
import { AdminPager } from "@/components/admin/AdminPager";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { RichText } from "@/components/site/RichText";
import { usePaginatedSearch } from "@/hooks/use-paginated-search";
import { BUILT_IN_LEGAL } from "@/lib/legal-pages";
import { isOlderRecord, pageBody, textToHtml } from "@/lib/page-content";

// Pages shown at /pages/<slug>: the legal pages and any new ones (refund
// policy, disclaimer...). Reached from CMS → "Legal & Pages". Content is rich
// text (the backend sanitizes it on save). Privacy Policy and Terms are built
// in: the site shows the built-in text until their page here is published
// with some content, and "Start from current text" copies that text in.
// Their records from before the editor (no `format`) are ignored by the site
// and listed as "Old text, not shown" (lib/page-content.ts shownBody).
export const Route = createFileRoute("/admin-dashboard/pages")({
  component: PagesPage,
});

type PageDoc = {
  _id: string;
  slug: string;
  title: string;
  content?: unknown;
  format?: string;
  status?: "draft" | "published";
  updatedBy?: { name?: string };
};
type Form = { slug: string; title: string; content: string; status: "draft" | "published" };

const emptyForm: Form = { slug: "", title: "", content: "", status: "draft" };

const isBuiltIn = (slug: string) => BUILT_IN_LEGAL.some((b) => b.slug === slug);
/** A built-in page's record from before the editor: the site ignores it. */
const isIgnored = (p: PageDoc) => isBuiltIn(p.slug) && isOlderRecord(p);

/** Lowercase words joined by hyphens, as the page's address. */
const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9-\s]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-");
/** The address as saved: no hyphens at either end (kept while typing). */
const finalSlug = (s: string) => s.replace(/^-+|-+$/g, "");

/** Stored content as editor HTML (older pages are plain text). */
const editorHtml = (content: unknown) => {
  const body = pageBody(content);
  return body.kind === "html" ? body.value : body.kind === "text" ? textToHtml(body.value) : "";
};

function PagesPage() {
  useBreadcrumbs([{ label: "CMS", href: "/admin-dashboard/cms" }, { label: "Pages" }]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { data: pagesRes, isLoading } = useQuery({
    queryKey: ["ad-pages", statusFilter],
    queryFn: () =>
      pageService.adminGetPages(
        statusFilter === "all" ? undefined : { status: statusFilter as "draft" | "published" },
      ),
  });
  const pages = unwrapList<PageDoc>(pagesRes);
  // Built-in legal pages with no page here yet (only knowable with no filter).
  const missingBuiltIns =
    statusFilter === "all" && !isLoading
      ? BUILT_IN_LEGAL.filter((b) => !pages.some((p) => p.slug === b.slug))
      : [];

  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PageDoc | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);
  const [baseline, setBaseline] = useState<Form>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState(false);

  const { search, setSearch, paginated, page, setPage, totalPages } = usePaginatedSearch(pages, [
    "slug",
    "title",
  ]);

  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);
  const builtIn = BUILT_IN_LEGAL.find((b) => b.slug === form.slug);

  const start = (doc: PageDoc | null, f: Form) => {
    setEditing(doc);
    setForm(f);
    setBaseline(f);
    setOpen(true);
  };
  const openCreate = () => start(null, emptyForm);
  const openEdit = (p: PageDoc) =>
    start(p, {
      slug: p.slug ?? "",
      title: p.title ?? "",
      // An ignored older record's text isn't carried over (some are damaged):
      // start from the current text or write new text.
      content: isIgnored(p) ? "" : editorHtml(p.content),
      status: p.status ?? "draft",
    });
  const openBuiltIn = (b: { slug: string; title: string }) =>
    start(null, { ...emptyForm, slug: b.slug, title: b.title });

  const close = (o: boolean) => {
    if (!o && dirty && !window.confirm("Discard your changes to this page?")) return;
    setOpen(o);
  };

  // Fills the editor with the built-in page, with the contact email from Settings.
  const startFromCurrent = async () => {
    if (form.content && !window.confirm("Replace the text in the editor with the current page?"))
      return;
    setLoadingText(true);
    try {
      const [{ legalPageHtml }, settings] = await Promise.all([
        import("@/lib/legal-html"),
        qc
          .fetchQuery({
            queryKey: ["site-settings"],
            queryFn: getSettings,
            staleTime: 5 * 60 * 1000,
          })
          .catch(() => null),
      ]);
      const email = unwrapItem<{ contactEmail?: string }>(settings)?.contactEmail ?? "";
      const html = legalPageHtml(form.slug, email);
      if (!html) throw new Error("no built-in page");
      setForm((f) => ({ ...f, content: html }));
    } catch {
      toast.error("Couldn't load the current text, start from a blank page");
    } finally {
      setLoadingText(false);
    }
  };

  const saveMut = useMutation({
    mutationFn: () => {
      if (editing) {
        const { slug, ...rest } = form;
        return pageService.updatePage(editing._id, rest);
      }
      return pageService.createPage({ ...form, slug: finalSlug(form.slug) });
    },
    onSuccess: () => {
      toast.success(editing ? "Page updated" : "Page created");
      qc.invalidateQueries({ queryKey: ["ad-pages"] });
      qc.invalidateQueries({ queryKey: ["page", finalSlug(form.slug)] });
      setOpen(false);
    },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      toast.error(err?.response?.data?.message ?? "Could not save page"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => pageService.deletePage(id),
    onSuccess: () => {
      toast.success("Page deleted");
      qc.invalidateQueries({ queryKey: ["ad-pages"] });
      setDeleteTarget(null);
    },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      toast.error(err?.response?.data?.message ?? "Could not delete page"),
  });

  return (
    <div>
      <PageHeader
        title="Pages"
        description="Legal pages and other long pages, shown at /pages/<address>."
        actions={
          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" onClick={openCreate}>
              New page
            </Button>
          </div>
        }
      />
      <div className="mb-2">
        <Input
          placeholder="Search pages…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[200px]">Title</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Updated By</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && <LoadingRows colSpan={4} />}
          {!search.trim() &&
            missingBuiltIns.map((b) => (
              <TableRow key={b.slug}>
                <TableCell>
                  <div className="font-medium">{b.title}</div>
                  <div className="text-xs text-muted-foreground">/pages/{b.slug}</div>
                </TableCell>
                <TableCell>
                  <StatusBadge tone="neutral">Built-in text</StatusBadge>
                </TableCell>
                <TableCell>-</TableCell>
                <TableCell className="text-right">
                  <Button size="sm" variant="outline" onClick={() => openBuiltIn(b)}>
                    Customise
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          {!isLoading &&
            paginated.map((p) => (
              <TableRow key={p._id}>
                <TableCell>
                  <div className="font-medium">{p.title}</div>
                  <div className="text-xs text-muted-foreground">/pages/{p.slug}</div>
                </TableCell>
                <TableCell>
                  {isIgnored(p) ? (
                    <StatusBadge tone="neutral">Old text, not shown</StatusBadge>
                  ) : p.status === "published" ? (
                    <StatusBadge tone="success">Published</StatusBadge>
                  ) : (
                    <StatusBadge tone="warning">Draft</StatusBadge>
                  )}
                </TableCell>
                <TableCell>{p.updatedBy?.name ?? "-"}</TableCell>
                <TableCell className="space-x-2 text-right">
                  {p.status === "published" && (
                    <Button size="sm" variant="ghost" asChild>
                      <Link to="/pages/$slug" params={{ slug: p.slug }} target="_blank">
                        View <ExternalLink className="ml-1 h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => openEdit(p)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeleteTarget(p._id)}
                    disabled={deleteMut.isPending}
                  >
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          {!isLoading && pages.length === 0 && missingBuiltIns.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                No pages yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <AdminPager page={page} totalPages={totalPages} onPageChange={setPage} />

      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-6xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit page" : "New page"}</DialogTitle>
            {builtIn && (
              <DialogDescription>
                {editing && isIgnored(editing)
                  ? `This page's saved text is from before the editor, so the site shows the built-in ${builtIn.title} instead. Start from the current text (or write new text) and publish it to replace it.`
                  : `The site shows the built-in ${builtIn.title} until this page is published with some text.`}
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="page-title">Title</Label>
                  <Input
                    id="page-title"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="page-slug">Address</Label>
                  <Input
                    id="page-slug"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: toSlug(e.target.value) })}
                    disabled={!!editing || !!(builtIn && !editing && baseline.slug)}
                    placeholder="e.g. refund-policy"
                  />
                  <p className="text-xs text-muted-foreground">
                    /pages/{finalSlug(form.slug) || "…"}
                  </p>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex min-h-8 items-center justify-between gap-2">
                  <Label htmlFor="page-content">Content</Label>
                  {builtIn && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={startFromCurrent}
                      disabled={loadingText}
                    >
                      <FileText className="mr-1 h-3.5 w-3.5" />
                      {loadingText ? "Loading…" : "Start from current text"}
                    </Button>
                  )}
                </div>
                <RichTextEditor
                  id="page-content"
                  value={form.content}
                  onChange={(content) => setForm((f) => ({ ...f, content }))}
                  minHeight="22rem"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm({ ...form, status: v as "draft" | "published" })}
                >
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft (hidden)</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="min-w-0">
              <div className="mb-1.5 flex min-h-8 items-center text-sm font-medium">Preview</div>
              <div className="pointer-events-none rounded-xl border border-border bg-card p-6">
                <h1 className="font-display text-2xl font-extrabold md:text-3xl">
                  {form.title || "Untitled page"}
                </h1>
                {form.content ? (
                  <RichText html={form.content} className="rich-content mt-5" />
                ) : (
                  <p className="mt-5 text-sm text-muted-foreground">
                    {builtIn
                      ? `No text yet: the site shows the built-in ${builtIn.title}.`
                      : "No text yet."}
                  </p>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => saveMut.mutate()}
              disabled={saveMut.isPending || !finalSlug(form.slug) || !form.title.trim()}
            >
              {saveMut.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget)}
        isPending={deleteMut.isPending}
        itemLabel="this page"
      />
    </div>
  );
}
