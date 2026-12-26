import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { QuestionImage } from "@/components/site/QuestionImage";
import { resolveMediaUrl } from "@/services/mediaService";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DataCard, SearchInput } from "@/components/admin/DataCard";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { FilterChips } from "@/components/admin/FilterChips";
import { FormDrawer } from "@/components/admin/FormDrawer";
import { LoadingRows, TableMessageRow } from "@/components/admin/LoadingRows";
import { AdminPager } from "@/components/admin/AdminPager";
import { StatusBadge, type Tone } from "@/components/admin/StatusBadge";
import { usePaginatedSearch } from "@/hooks/use-paginated-search";
import { unwrapList } from "@/lib/api-unwrap";
import { apiError } from "@/lib/admin/ui-helpers";
import * as reportService from "@/services/reportService";

export const Route = createFileRoute("/admin-dashboard/reports")({
  component: ReportsPage,
});

type ReportStatus = "pending" | "reviewed" | "resolved";
type StatusFilter = "all" | ReportStatus;
type Report = {
  _id: string;
  status: ReportStatus;
  reason?: string;
  adminNote?: string;
  createdAt: string;
  user?: { name?: string; email?: string };
  question?: { questionText?: string; image?: string };
  test?: { title?: string };
};

const STATUSES: ReportStatus[] = ["pending", "reviewed", "resolved"];
const STATUS_META: Record<ReportStatus, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "warning" },
  reviewed: { label: "Reviewed", tone: "info" },
  resolved: { label: "Resolved", tone: "success" },
};

function ReportsPage() {
  useBreadcrumbs([{ label: "Reports" }]);
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const reportsQuery = useQuery({
    queryKey: ["ad-reports", statusFilter],
    queryFn: () =>
      reportService.adminGetReports(statusFilter === "all" ? undefined : { status: statusFilter }),
  });
  const reports = unwrapList<Report>(reportsQuery.data);

  // Reason, question text and reporter are all searchable.
  const searchable = reports.map((r) => ({
    ...r,
    _searchText: `${r.reason ?? ""} ${r.question?.questionText ?? ""} ${r.user?.name ?? ""} ${r.user?.email ?? ""}`,
  }));
  const { search, setSearch, paginated, page, setPage, totalPages } = usePaginatedSearch(
    searchable,
    ["_searchText"],
  );

  const [reviewing, setReviewing] = useState<Report | null>(null);
  const [status, setStatus] = useState<ReportStatus>("pending");
  const [adminNote, setAdminNote] = useState("");
  const dirty = !!reviewing && (status !== reviewing.status || adminNote !== (reviewing.adminNote ?? ""));

  const openReview = (r: Report) => {
    setReviewing(r);
    setStatus(r.status ?? "pending");
    setAdminNote(r.adminNote ?? "");
  };

  const saveMut = useMutation({
    mutationFn: () => reportService.adminUpdateReport(reviewing!._id, { status, adminNote }),
    onSuccess: () => {
      toast.success("Report updated");
      qc.invalidateQueries({ queryKey: ["ad-reports"] });
      // The Dashboard tile and the sidebar badge count pending reports.
      qc.invalidateQueries({ queryKey: ["admin", "analytics-overview"] });
      setReviewing(null);
    },
    onError: (err) => toast.error(apiError(err, "Could not update report")),
  });

  return (
    <div>
      <PageHeader title="Question Reports" description="Questions that students have reported." />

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
                ...STATUSES.map((s) => ({ value: s, label: STATUS_META[s].label })),
              ]}
            />
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search reports…"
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
              <TableHead>Reported by</TableHead>
              <TableHead>Question</TableHead>
              <TableHead className="min-w-[200px]">Test</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Reported</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reportsQuery.isLoading && <LoadingRows colSpan={7} />}
            {!reportsQuery.isLoading &&
              !reportsQuery.isError &&
              paginated.map((r) => {
                const meta = STATUS_META[r.status] ?? STATUS_META.pending;
                return (
                  <TableRow key={r._id}>
                    <TableCell>
                      <div className="font-medium">{r.user?.name || "-"}</div>
                      <div className="text-xs text-muted-foreground">{r.user?.email}</div>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">{r.question?.questionText}</TableCell>
                    <TableCell className="text-muted-foreground">{r.test?.title ?? "-"}</TableCell>
                    <TableCell className="max-w-xs truncate">{r.reason}</TableCell>
                    <TableCell>
                      <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => openReview(r)}>
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            {!reportsQuery.isLoading && (reportsQuery.isError || paginated.length === 0) && (
              <TableMessageRow
                colSpan={7}
                isError={reportsQuery.isError}
                onRetry={() => reportsQuery.refetch()}
                search={search}
                noun="reports"
                emptyText={statusFilter === "pending" ? "No pending reports. All clear." : "No reports found."}
              />
            )}
          </TableBody>
        </Table>
      </DataCard>

      <FormDrawer
        open={!!reviewing}
        onOpenChange={(open) => !open && setReviewing(null)}
        title="Review report"
        description={reviewing?.user?.name ? `Reported by ${reviewing.user.name}` : undefined}
        dirty={dirty}
        onSubmit={() => !saveMut.isPending && saveMut.mutate()}
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setReviewing(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saveMut.isPending}>
              {saveMut.isPending ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        {reviewing && (
          <div className="space-y-4 text-sm">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Question</Label>
              <p className="rounded-xl bg-muted/50 p-3">{reviewing.question?.questionText ?? "-"}</p>
              {reviewing.question?.image && (
                <QuestionImage src={resolveMediaUrl(reviewing.question.image)} className="mt-2" />
              )}
            </div>
            {reviewing.test?.title && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Test</Label>
                <p>{reviewing.test.title}</p>
              </div>
            )}
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Reason</Label>
              <p className="whitespace-pre-wrap">{reviewing.reason || "-"}</p>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <FilterChips<ReportStatus>
                value={status}
                onChange={setStatus}
                options={STATUSES.map((s) => ({ value: s, label: STATUS_META[s].label }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="report-note">Admin note</Label>
              <Textarea
                id="report-note"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="e.g. fixed correct answer to option C"
              />
            </div>
          </div>
        )}
      </FormDrawer>
    </div>
  );
}
