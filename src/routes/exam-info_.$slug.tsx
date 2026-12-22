import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, ChevronRight, ExternalLink, GraduationCap } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { AppLink } from "@/components/site/AppLink";
import { NotFoundState } from "@/components/admin/NotFoundState";
import { unwrapItem, unwrapList } from "@/lib/api-unwrap";
import {
  ALERT_TYPE_META,
  alertIdFromSlug,
  alertSlug,
  formatAlertDate,
  isOldAlert,
  type ExamAlert,
} from "@/lib/exam-alerts";
import {
  DETAIL_STALE_MS,
  alertSeo,
  loadHeadData,
  pageHead,
  prefetchPageData,
} from "@/lib/page-meta";
import type { ApiError } from "@/lib/study-material";
import * as examAlertService from "@/services/examAlertService";

// One exam alert's public page: /exam-info/<title-in-url-form>-<id>
// (lib/exam-alerts.ts). Linked from /exam-info and listed in the sitemap.

const alertQuery = (id: string) =>
  queryOptions({
    queryKey: ["public-exam-alert", id],
    queryFn: () => examAlertService.getExamAlert(id),
    staleTime: DETAIL_STALE_MS,
  });

// The exam's other dates ("More dates for SSC CGL").
const examAlertsQuery = (seriesId: string) =>
  queryOptions({
    queryKey: ["public-exam-alerts-for-series", seriesId],
    queryFn: () => examAlertService.getExamAlerts({ testSeries: seriesId }),
    staleTime: DETAIL_STALE_MS,
  });

export const Route = createFileRoute("/exam-info_/$slug")({
  // Loads the alert into the query cache for the page below, and builds the
  // page title from it (lib/page-meta.ts). The canonical URL uses the alert's
  // current title, so an old link points search engines to the new one.
  loader: ({ params, context: { queryClient } }) =>
    loadHeadData(async () => {
      const id = alertIdFromSlug(params.slug);
      if (!id) return null;
      const alert = unwrapItem<ExamAlert>(
        await queryClient.ensureQueryData({ ...alertQuery(id), revalidateIfStale: true }),
      );
      if (!alert) return null;
      if (alert.testSeries) {
        await prefetchPageData(queryClient, [examAlertsQuery(alert.testSeries._id)]);
      }
      const path = `/exam-info/${alertSlug(alert)}`;
      return { seo: alertSeo(alert, path), path, old: isOldAlert(alert) };
    }),
  head: ({ loaderData, params }) =>
    pageHead({
      ...(loaderData?.item?.seo ?? { title: "Exam Alerts" }),
      path: loaderData?.item?.path ?? `/exam-info/${params.slug}`,
      // Old alerts stay visible but out of search results (lib/exam-alerts.ts).
      noindex: loaderData?.notFound || loaderData?.item?.old,
    }),
  component: ExamAlertPage,
});

function ExamAlertPage() {
  const { slug } = Route.useParams();
  const id = alertIdFromSlug(slug);

  const { data, isLoading, isError, error } = useQuery({
    ...alertQuery(id ?? ""),
    enabled: !!id,
    retry: (n, err) => (err as ApiError)?.response?.status !== 404 && n < 2,
  });
  const alert = unwrapItem<ExamAlert>(data);
  const notFound = !id || (error as ApiError | null)?.response?.status === 404;
  const meta = alert ? (ALERT_TYPE_META[alert.type] ?? ALERT_TYPE_META.other) : null;

  const seriesId = alert?.testSeries?._id;
  const { data: examAlertsRes } = useQuery({
    ...examAlertsQuery(seriesId ?? ""),
    enabled: !!seriesId,
  });
  const otherDates = unwrapList<ExamAlert>(examAlertsRes)
    .filter((a) => a._id !== alert?._id)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <SiteShell>
      <div className="container mx-auto px-4 lg:px-6 py-10 max-w-3xl">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Exam Alerts", to: "/exam-info" },
            { label: alert?.title ?? "Alert" },
          ]}
        />
        <Button variant="ghost" size="sm" asChild className="mt-4 -ml-2">
          <Link to="/exam-info">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Exam Alerts
          </Link>
        </Button>

        {notFound ? (
          <div className="mt-8">
            <NotFoundState
              what="Exam alert"
              backHref="/exam-info"
              backLabel="Back to Exam Alerts"
            />
          </div>
        ) : isLoading ? (
          <div className="mt-6 space-y-4">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : isError || !alert || !meta ? (
          <Card className="mt-8 p-10 text-center">
            <p className="text-sm text-muted-foreground">Couldn't load this exam alert.</p>
          </Card>
        ) : (
          <>
            <Card className="p-6 lg:p-8 mt-6">
              <Badge className={`border-transparent ${meta.badge}`}>{meta.label}</Badge>
              <h1 className="mt-3 text-2xl md:text-3xl font-display font-extrabold">
                {alert.title}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" />
                  {formatAlertDate(alert.date)}
                </span>
                {alert.category?.name && <span>{alert.category.name}</span>}
              </div>
              {alert.description && (
                <p className="mt-5 text-[15px] leading-7 whitespace-pre-line">
                  {alert.description}
                </p>
              )}
              {alert.link && (
                <Button asChild className="mt-6">
                  <AppLink href={alert.link}>
                    Official details <ExternalLink className="h-4 w-4 ml-1" />
                  </AppLink>
                </Button>
              )}
            </Card>

            {alert.testSeries && (
              <Card className="p-5 mt-4">
                <Link
                  to="/exams/$id"
                  params={{ id: alert.testSeries._id }}
                  className="flex items-center gap-3 group"
                >
                  <span className="h-10 w-10 rounded-lg grid place-items-center shrink-0 bg-primary/10 text-primary">
                    <GraduationCap className="h-5 w-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium group-hover:text-primary">
                      Prepare for {alert.testSeries.name}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      Free mock tests, previous year papers, syllabus and exam pattern
                    </span>
                  </span>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </Link>
              </Card>
            )}

            {alert.testSeries && otherDates.length > 0 && (
              <Card className="p-5 mt-4">
                <h2 className="font-display font-bold text-lg mb-3">
                  More dates for {alert.testSeries.name}
                </h2>
                <ul className="divide-y divide-border">
                  {otherDates.map((a) => {
                    const m = ALERT_TYPE_META[a.type] ?? ALERT_TYPE_META.other;
                    return (
                      <li key={a._id} className="py-2.5 flex items-center gap-3">
                        <Badge className={`border-transparent text-[10px] ${m.badge}`}>
                          {m.label}
                        </Badge>
                        <Link
                          to="/exam-info/$slug"
                          params={{ slug: alertSlug(a) }}
                          className="flex-1 min-w-0 text-sm font-medium truncate hover:text-primary hover:underline"
                        >
                          {a.title}
                        </Link>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {formatAlertDate(a.date)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}
