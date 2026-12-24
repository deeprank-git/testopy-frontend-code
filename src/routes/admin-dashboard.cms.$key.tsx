import { createFileRoute, useBlocker } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FilePenLine, History, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { EmptyState, ErrorState } from "@/components/admin/EmptyState";
import { SectionForm } from "@/components/admin/cms/SectionForm";
import { PreviewFrame } from "@/components/admin/cms/PreviewFrame";
import { PREVIEWS } from "@/components/admin/cms/previews";
import { EmailPreview } from "@/components/admin/cms/EmailPreview";
import { useEmailSections } from "@/components/admin/cms/use-email-sections";
import { isEmailSection } from "@/lib/cms/email-sections";
import { apiError } from "@/lib/admin/ui-helpers";
import { fromForm, isDirty, toForm, type FormState } from "@/lib/cms/form";
import { ADMIN_CONTENT_KEY } from "@/lib/cms/query";
import { sectionByKey } from "@/lib/cms/registry";
import { resolveSection } from "@/lib/cms/resolve";
import type { SectionDef } from "@/lib/cms/types";
import { timeAgo } from "@/lib/notifications";
import {
  adminListContent,
  getRevisions,
  resetContent,
  saveContent,
  type ContentDoc,
} from "@/services/contentService";

export const Route = createFileRoute("/admin-dashboard/cms/$key")({ component: CmsEditorPage });

function CmsEditorPage() {
  const { key } = Route.useParams();
  // Email sections come from the backend (CMS → Emails).
  const isEmail = key.startsWith("email.");
  const emails = useEmailSections();
  const def =
    sectionByKey(key) ?? (isEmail ? emails.sections.find((s) => s.key === key) : undefined);
  useBreadcrumbs([
    { label: "CMS", href: "/admin-dashboard/cms" },
    { label: def?.label ?? (isEmail && emails.isLoading ? "Email" : "Unknown section") },
  ]);
  if (!def && isEmail && emails.isLoading) return <Skeleton className="h-96 w-full" />;
  if (!def && isEmail && emails.isError)
    return <ErrorState what="the emails" onRetry={() => emails.refetch()} />;
  if (!def) {
    return (
      <EmptyState
        icon={FilePenLine}
        title="Unknown section"
        description={`There is no CMS section called "${key}".`}
      />
    );
  }
  // Keyed so switching sections starts from a fresh form.
  return <SectionEditor key={def.key} def={def} />;
}

const status = (e: unknown) => (e as { response?: { status?: number } })?.response?.status;

function SectionEditor({ def }: { def: SectionDef }) {
  const qc = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ADMIN_CONTENT_KEY,
    queryFn: adminListContent,
  });
  const doc = data?.data.find((d) => d.key === def.key);

  // `baseline` is what the form was loaded from (what "unsaved changes" means);
  // `openedAt` is that version's updatedAt (null = unsaved), sent with Save so
  // the backend can refuse to overwrite someone else's newer save (409).
  const [form, setForm] = useState<FormState>(() => toForm(def, doc?.data));
  const [baseline, setBaseline] = useState<FormState>(form);
  const [openedAt, setOpenedAt] = useState<string | null>(doc?.updatedAt ?? null);
  const dirty = isDirty(def, baseline, form);

  const load = (d: ContentDoc | undefined) => {
    const f = toForm(def, d?.data);
    setForm(f);
    setBaseline(f);
    setOpenedAt(d?.updatedAt ?? null);
  };
  // Follow the saved version (first load, after a save or reset) unless the
  // admin is mid-edit: then keep their changes, and Save reports the conflict.
  useEffect(() => {
    if (!isLoading && !dirty) load(doc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, doc?.updatedAt]);

  const [conflict, setConflict] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const afterWrite = () => {
    qc.invalidateQueries({ queryKey: ADMIN_CONTENT_KEY });
    qc.invalidateQueries({ queryKey: ["site-content", def.key] });
    qc.invalidateQueries({ queryKey: ["content-revisions", def.key] });
  };

  // `sent` is the form as it was when Save was pressed: the baseline becomes
  // exactly what was saved, so anything typed while saving stays unsaved.
  const saveMut = useMutation({
    mutationFn: ({ force, sent }: { force: boolean; sent: FormState }) =>
      saveContent(def.key, { data: fromForm(def, sent), expectedUpdatedAt: openedAt, force }),
    onSuccess: (res, { sent }) => {
      toast.success("Saved. The site now shows this text.");
      setBaseline(sent);
      setOpenedAt(res.data.updatedAt);
      setConflict(false);
      afterWrite();
    },
    onError: (e) => {
      if (status(e) === 409) setConflict(true);
      else toast.error(apiError(e, "Could not save"));
    },
  });

  const resetMut = useMutation({
    mutationFn: () => resetContent(def.key),
    onSuccess: () => {
      toast.success("Section reset to the built-in text");
      load(undefined);
      setConfirmReset(false);
      afterWrite();
    },
    onError: (e) => toast.error(apiError(e, "Could not reset")),
  });

  const reloadTheirs = async () => {
    const res = await refetch();
    load(res.data?.data.find((d) => d.key === def.key));
    setConflict(false);
    toast.success("Loaded the latest saved version");
  };

  const busy = saveMut.isPending || resetMut.isPending;
  useBlocker({
    shouldBlockFn: () => !window.confirm("Leave without saving? Your changes will be lost."),
    enableBeforeUnload: () => dirty,
    disabled: !dirty || busy,
  });

  const content = useMemo(() => resolveSection(def, fromForm(def, form)), [def, form]);
  const preview = isEmailSection(def)
    ? () => <EmailPreview sectionKey={def.key} data={fromForm(def, form)} />
    : PREVIEWS[def.key];

  if (isError) return <ErrorState what="this section" onRetry={() => refetch()} />;

  return (
    <>
      <PageHeader
        title={def.label}
        description={def.description}
        meta={
          doc ? (
            <span>
              Last saved {timeAgo(doc.updatedAt)}
              {doc.updatedBy?.name || doc.updatedBy?.email
                ? ` by ${doc.updatedBy?.name || doc.updatedBy?.email}`
                : ""}
            </span>
          ) : (
            <span>Using the built-in text</span>
          )
        }
        actions={
          <Button variant="outline" onClick={() => setHistoryOpen(true)}>
            <History className="size-4" /> History
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <div className="grid gap-6 pb-24 lg:grid-cols-2">
          <div className="min-w-0">
            {isEmailSection(def) && (
              <p className="mb-4 rounded-md border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                {def.placeholders.length ? (
                  <>
                    Placeholders you can use:{" "}
                    {def.placeholders.map((p) => (
                      <code
                        key={p}
                        className="mr-1.5 rounded bg-background px-1 py-0.5 text-foreground"
                      >
                        {`{{${p}}}`}
                      </code>
                    ))}
                  </>
                ) : (
                  "This email has no placeholders."
                )}{" "}
                The code or link box, the layout and the footer are fixed. A new line becomes a line
                break.
              </p>
            )}
            <SectionForm def={def} form={form} onChange={setForm} />
          </div>
          <div className="min-w-0 lg:sticky lg:top-20 lg:self-start">
            <PreviewFrame dirty={dirty}>
              {preview ? (
                preview(content)
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No preview for this section.
                </p>
              )}
            </PreviewFrame>
          </div>
        </div>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <Button
          onClick={() => saveMut.mutate({ force: false, sent: form })}
          disabled={!dirty || busy || isLoading}
        >
          {saveMut.isPending ? "Saving…" : "Save"}
        </Button>
        <Button variant="outline" onClick={() => setForm(baseline)} disabled={!dirty || busy}>
          Discard changes
        </Button>
        <span className="flex-1" />
        <Button
          variant="ghost"
          className="text-destructive hover:text-destructive"
          onClick={() => setConfirmReset(true)}
          disabled={!doc || busy}
        >
          <RotateCcw className="size-4" /> Reset section to default
        </Button>
      </div>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset "{def.label}" to the built-in text?</AlertDialogTitle>
            <AlertDialogDescription>
              Every edit in this section is removed from the site straight away. The current version
              stays in History, so you can bring it back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetMut.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                resetMut.mutate();
              }}
              disabled={resetMut.isPending}
            >
              {resetMut.isPending ? "Resetting…" : "Reset"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={conflict} onOpenChange={setConflict}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Someone else changed this section</AlertDialogTitle>
            <AlertDialogDescription>
              It was saved by someone else after you opened it. Reload their version (your changes
              are lost), or overwrite it with yours.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saveMut.isPending}>Cancel</AlertDialogCancel>
            <Button variant="outline" onClick={reloadTheirs} disabled={saveMut.isPending}>
              Reload
            </Button>
            <Button
              onClick={() => saveMut.mutate({ force: true, sent: form })}
              disabled={saveMut.isPending}
            >
              {saveMut.isPending ? "Saving…" : "Overwrite"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <HistorySheet
        def={def}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        onLoad={(data) => {
          setForm(toForm(def, data));
          setHistoryOpen(false);
          toast.success("Loaded. Check the preview, then Save to make it live.");
        }}
      />
    </>
  );
}

function HistorySheet({
  def,
  open,
  onOpenChange,
  onLoad,
}: {
  def: SectionDef;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLoad: (data: Record<string, unknown>) => void;
}) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["content-revisions", def.key],
    queryFn: () => getRevisions(def.key),
    enabled: open,
  });
  const revs = data?.data ?? [];
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto">
        <SheetHeader>
          <SheetTitle>History</SheetTitle>
          <SheetDescription>
            The last 10 saved versions. Loading one puts it in the form; Save makes it live.
          </SheetDescription>
        </SheetHeader>
        <div className="mt-4 space-y-2">
          {isError ? (
            <ErrorState what="the history" onRetry={() => refetch()} />
          ) : isLoading ? (
            [0, 1, 2].map((i) => <Skeleton key={i} className="h-14 w-full" />)
          ) : revs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No saved versions yet.</p>
          ) : (
            revs.map((r, i) => {
              const isReset = Object.keys(r.data ?? {}).length === 0;
              const by = r.savedBy?.name || r.savedBy?.email;
              return (
                <div
                  key={r._id}
                  className="flex items-center gap-3 rounded-lg border border-border p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {new Date(r.createdAt).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                      {i === 0 && (
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          current
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {isReset ? "Reset to built-in text" : "Saved"}
                      {by ? ` by ${by}` : ""}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => onLoad(r.data ?? {})}>
                    Load into form
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
