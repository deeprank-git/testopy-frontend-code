import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, Download, Eye, FileText, Share2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { StudyMaterialThumbnail } from "@/components/site/study-material/StudyMaterialThumbnail";
import { StudyMaterialCard } from "@/components/site/study-material/StudyMaterialCard";
import { NotFoundState } from "@/components/admin/NotFoundState";
import { unwrapItem } from "@/lib/api-unwrap";
import { useCountView } from "@/hooks/use-count-view";
import {
  contentTypeLabel,
  formatBytes,
  formatCount,
  languageLabel,
  type ApiError,
  type PdfItem,
} from "@/lib/study-material";
import * as studyMaterialService from "@/services/studyMaterialService";
import { DETAIL_STALE_MS, loadHeadData, pageHead, pdfSeo } from "@/lib/page-meta";
import { resolveMediaUrl } from "@/services/mediaService";

// Fetched without counting a view; the page counts one view once it's open
// (useCountView below).
const pdfQuery = (slug: string) =>
  queryOptions({
    queryKey: ["public-pdf", slug],
    queryFn: () => studyMaterialService.getPdf(slug, { countView: false }),
    staleTime: DETAIL_STALE_MS,
  });

export const Route = createFileRoute("/study-material_/$slug")({
  // Loads the PDF into the query cache for the page below, and builds the
  // page title from it (lib/page-meta.ts).
  loader: ({ params, context: { queryClient } }) =>
    loadHeadData(async () => {
      const pdf = unwrapItem<PdfItem>(
        await queryClient.ensureQueryData({ ...pdfQuery(params.slug), revalidateIfStale: true }),
      );
      return pdf ? pdfSeo(pdf, `/study-material/${params.slug}`) : null;
    }),
  head: ({ loaderData, params }) =>
    pageHead({
      ...(loaderData?.item ?? {
        title: "Study Material",
        description: "Download free study material for government exams on Testopy.",
      }),
      path: `/study-material/${params.slug}`,
      noindex: loaderData?.notFound,
    }),
  component: PdfDetailPage,
});

function PdfDetailPage() {
  const { slug } = Route.useParams();

  const {
    data: res,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    ...pdfQuery(slug),
    refetchOnWindowFocus: false,
    retry: (failureCount, err) => (err as ApiError)?.response?.status !== 404 && failureCount < 2,
  });
  const pdf = unwrapItem<PdfItem>(res);
  useCountView(slug, !!pdf, studyMaterialService.countPdfView);
  const related: PdfItem[] = Array.isArray(res?.related) ? res.related : [];
  const notFound = (error as ApiError | null)?.response?.status === 404;

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: pdf?.title, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    }
  };

  return (
    <SiteShell>
      <div className="container mx-auto px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", to: "/" },
            { label: "Study Material", to: "/study-material" },
            ...(pdf?.category?.name ? [{ label: pdf.category.name }] : []),
            { label: pdf?.title ?? "Study Material" },
          ]}
        />

        {notFound ? (
          <div className="mt-8">
            <NotFoundState
              what="Study material"
              backHref="/study-material"
              backLabel="Back to Study Material"
            />
          </div>
        ) : isError ? (
          <Card className="mt-8 p-10 text-center">
            <p className="text-sm text-muted-foreground">Couldn't load this study material.</p>
            <Button variant="outline" className="mt-4" onClick={() => refetch()}>
              Retry
            </Button>
          </Card>
        ) : isLoading || !pdf ? (
          <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
            <Card className="space-y-4 p-6">
              <Skeleton className="h-5 w-40 rounded-full" />
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="aspect-[16/9] w-full rounded-lg" />
            </Card>
            <Card className="space-y-3 p-5">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-10 w-full" />
            </Card>
          </div>
        ) : (
          <>
            <Button variant="ghost" size="sm" asChild className="-ml-2 mt-3">
              <Link to="/study-material">
                <ArrowLeft className="mr-1 h-4 w-4" />
                All Study Material
              </Link>
            </Button>

            <div className="mt-2 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
              <Card className="space-y-4 p-5 md:p-6">
                <div className="flex flex-wrap gap-1.5 text-xs font-medium">
                  {pdf.category?.name && (
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                      {pdf.category.name}
                    </span>
                  )}
                  {pdf.subCategory && (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-foreground/80">
                      {pdf.subCategory}
                    </span>
                  )}
                  <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">
                    {contentTypeLabel(pdf.contentType)}
                  </span>
                </div>

                <h1 className="font-display text-2xl font-extrabold leading-tight md:text-3xl">
                  {pdf.title}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4" />
                    {format(new Date(pdf.createdAt), "MMMM d, yyyy")}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Download className="h-4 w-4" />
                    {formatCount(pdf.downloads)} {pdf.downloads === 1 ? "download" : "downloads"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="h-4 w-4" />
                    {formatCount(pdf.views)} {pdf.views === 1 ? "view" : "views"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-4 w-4" />
                    {pdf.file.pages ?? "-"} pages · {formatBytes(pdf.file.size)}
                  </span>
                  <button
                    type="button"
                    onClick={share}
                    className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                  >
                    <Share2 className="h-4 w-4" />
                    Share
                  </button>
                </div>

                {pdf.description && (
                  <div className="whitespace-pre-line rounded-lg border border-emerald-200/70 bg-emerald-50/60 p-4 text-sm leading-relaxed dark:border-emerald-900/50 dark:bg-emerald-950/20">
                    {pdf.description}
                  </div>
                )}

                {pdf.thumbnail && (
                  <StudyMaterialThumbnail
                    thumbnail={pdf.thumbnail}
                    title={pdf.title}
                    categoryName={pdf.category?.name}
                    className="aspect-[16/9] w-full rounded-lg"
                  />
                )}
              </Card>

              <div className="space-y-4 lg:sticky lg:top-24">
                <Card className="p-5">
                  <h2 className="font-semibold">Get this study material</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Free to download - no login needed.
                  </p>
                  <Button
                    asChild
                    size="lg"
                    className="mt-4 w-full"
                  >
                    <a href={studyMaterialService.pdfDownloadUrl(pdf.slug)}>
                      <Download className="mr-2 h-5 w-5" /> Download
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="mt-2 w-full">
                    <a
                      href={resolveMediaUrl(pdf.file.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Eye className="mr-2 h-4 w-4" /> Open PDF viewer
                    </a>
                  </Button>
                </Card>

                <Card className="p-5">
                  <h2 className="mb-3 font-semibold">Study material details</h2>
                  <dl className="space-y-2.5 text-sm">
                    {[
                      ["Language", languageLabel(pdf.language)],
                      ["Type", contentTypeLabel(pdf.contentType)],
                      ["Category", pdf.category?.name],
                      ["Sub-category", pdf.subCategory],
                      ["Year", pdf.year ? String(pdf.year) : undefined],
                      ["Pages", pdf.file.pages ? String(pdf.file.pages) : undefined],
                      ["Size", pdf.file.size ? formatBytes(pdf.file.size) : undefined],
                    ]
                      .filter(([, v]) => v)
                      .map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">{k}</dt>
                          <dd className="text-right font-medium">{v}</dd>
                        </div>
                      ))}
                  </dl>
                </Card>
              </div>
            </div>

            {related.length > 0 && (
              <section className="mt-10">
                <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
                  <span className="h-4 w-1 rounded-full bg-primary" />
                  More {pdf.category?.name ?? ""} Study Material
                </h2>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {related.map((r) => (
                    <StudyMaterialCard key={r._id} pdf={r} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </SiteShell>
  );
}
