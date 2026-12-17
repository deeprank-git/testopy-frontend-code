import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { FileText, Search, SlidersHorizontal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { StudyMaterialCard } from "@/components/site/study-material/StudyMaterialCard";
import { StudyMaterialFilters } from "@/components/site/study-material/StudyMaterialFilters";
import { AdminPager } from "@/components/admin/AdminPager";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  PDF_PAGE_SIZE,
  PDF_SORTS,
  PDF_CONTENT_TYPES,
  parsePdfSearch,
  withPdfFilter,
  type PdfFilterKey,
  type PdfSearch,
  type PdfSort,
} from "@/lib/study-material";
import { cn } from "@/lib/utils";
import * as studyMaterialService from "@/services/studyMaterialService";
import { DETAIL_STALE_MS, prefetchPageData, withCanonical } from "@/lib/page-meta";

// Loaded by the route loader too, so the server sends the page filled in
// (lib/page-meta.ts).
const pdfListQuery = (search: PdfSearch) =>
  queryOptions({
    queryKey: ["public-pdfs", search],
    queryFn: () => studyMaterialService.listPdfs(search),
    staleTime: DETAIL_STALE_MS,
  });

export const Route = createFileRoute("/study-material")({
  validateSearch: (search: Record<string, unknown>): PdfSearch => parsePdfSearch(search),
  loaderDeps: ({ search }) => search,
  loader: ({ deps, context: { queryClient } }) =>
    prefetchPageData(queryClient, [pdfListQuery(deps)]),
  head: () =>
    withCanonical("/study-material", {
      meta: [
        { title: "Free Study Material - Previous Papers, Mock Tests & Notes | Testopy" },
        {
          name: "description",
          content:
            "Download free study material for SSC, Banking, Railway, WBPSC, Police and other government exams: previous year papers, mock tests, GK and current affairs in English, Hindi and Bengali.",
        },
        { property: "og:title", content: "Study Material - Testopy" },
        { property: "og:description", content: "Free study material for competitive exams." },
      ],
    }),
  component: PdfsPage,
});

function PdfsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (next: PdfSearch) => navigate({ search: next, replace: true });

  // Search box: local state for instant typing, pushed to the URL once debounced.
  const [qInput, setQInput] = useState(search.q ?? "");
  const debouncedQ = useDebouncedValue(qInput, 350);
  useEffect(() => {
    const q = debouncedQ.trim() || undefined;
    if (q !== search.q) setSearch({ ...search, q, page: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);
  // Keep the box in sync when the URL changes from elsewhere (back button, Clear).
  useEffect(() => {
    if ((search.q ?? "") !== debouncedQ.trim()) setQInput(search.q ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.q]);

  const { data, isLoading, isError, refetch } = useQuery({
    ...pdfListQuery(search),
    placeholderData: keepPreviousData,
  });

  const items = data?.data ?? [];
  const total = data?.total ?? 0;
  const page = data?.page ?? 1;
  const pages = data?.pages ?? 1;
  const from = total === 0 ? 0 : (page - 1) * PDF_PAGE_SIZE + 1;
  const to = Math.min(page * PDF_PAGE_SIZE, total);

  const onSelect = (key: PdfFilterKey, value: string) =>
    setSearch(withPdfFilter(search, key, value));
  const onClear = () => setSearch(search.q ? { q: search.q } : {});

  const filters = (
    <StudyMaterialFilters
      facets={data?.facets}
      search={search}
      total={total}
      onSelect={onSelect}
      onClear={onClear}
    />
  );

  return (
    <SiteShell>
      <div className="container mx-auto px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Study Material" }]} />

        {/* Library header */}
        <section className="relative mt-6 overflow-hidden rounded-[32px] border border-border bg-card px-6 py-10 md:px-10 md:py-12">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-dots opacity-50 mask-fade-radial"
          />
          <div
            aria-hidden
            className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-green/15 blur-3xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-24 right-40 h-64 w-64 rounded-full bg-brand-violet/10 blur-3xl"
          />
          <div className="relative grid items-end gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <div className="eyebrow text-brand-green">Digital library</div>
              <h1 className="type-display-lg mt-3">Study material, beautifully organised.</h1>
              <p className="mt-3 max-w-lg text-muted-foreground">
                Previous year papers, practice sets, notes and syllabus PDFs in English, Hindi and
                Bengali - preview online or download free.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={qInput}
                  onChange={(e) => setQInput(e.target.value)}
                  placeholder="Search by title, subject, exam…"
                  className="h-12 rounded-2xl bg-background pl-11"
                  aria-label="Search study material"
                />
              </div>
              <div className="flex gap-2">
                <Select
                  value={search.sort ?? "latest"}
                  onValueChange={(v) =>
                    setSearch({
                      ...search,
                      sort: v === "latest" ? undefined : (v as PdfSort),
                      page: undefined,
                    })
                  }
                >
                  <SelectTrigger
                    className="h-10 flex-1 rounded-xl bg-background"
                    aria-label="Sort study material"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PDF_SORTS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" className="h-10 rounded-xl lg:hidden">
                      <SlidersHorizontal className="mr-1.5 h-4 w-4" /> Filters
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-80 overflow-y-auto">
                    <SheetHeader>
                      <SheetTitle className="sr-only">Filters</SheetTitle>
                    </SheetHeader>
                    <div className="px-4 pb-6">{filters}</div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          </div>

          {/* Content-type shelves (same filter as the sidebar's "type") */}
          <div className="no-scrollbar relative -mx-6 mt-8 flex gap-2 overflow-x-auto px-6 md:mx-0 md:px-0">
            <button
              onClick={() => setSearch({ ...search, contentType: undefined, page: undefined })}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition",
                !search.contentType
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background hover:bg-muted",
              )}
            >
              Everything
            </button>
            {PDF_CONTENT_TYPES.map((t) => {
              const n = data?.facets?.contentType?.find((f) => f.value === t.value)?.count;
              const active = search.contentType === t.value;
              return (
                <button
                  key={t.value}
                  onClick={() => onSelect("contentType", t.value)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition",
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background hover:bg-muted",
                  )}
                >
                  {t.label}
                  {n ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[11px] tabular",
                        active ? "bg-background/20" : "bg-muted",
                      )}
                    >
                      {n}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
          <aside className="hidden lg:block">
            <Card className="sticky top-24 rounded-3xl p-5">{filters}</Card>
          </aside>

          <main className="min-w-0">
            {!isLoading && !isError && total > 0 && (
              <div className="mb-3 flex items-center justify-between text-sm text-muted-foreground">
                <span>
                  Showing {from}–{to} of {total} study materials
                </span>
                <span>
                  Page {page} of {pages}
                </span>
              </div>
            )}

            {isLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Card key={i} className="overflow-hidden p-0">
                    <Skeleton className="aspect-[16/10] w-full rounded-none" />
                    <div className="space-y-3 p-4">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-8 w-full" />
                    </div>
                  </Card>
                ))}
              </div>
            ) : isError ? (
              <Card className="p-10 text-center">
                <p className="text-sm text-muted-foreground">
                  Couldn't load study material. Please try again.
                </p>
                <Button variant="outline" className="mt-4" onClick={() => refetch()}>
                  Retry
                </Button>
              </Card>
            ) : items.length === 0 ? (
              <Card className="flex flex-col items-center p-12 text-center">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-muted">
                  <FileText className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="mt-4 font-semibold">No study material matches your filters</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different search or clear the filters.
                </p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => {
                    setQInput("");
                    setSearch({});
                  }}
                >
                  Clear filters
                </Button>
              </Card>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {items.map((pdf) => (
                    <StudyMaterialCard key={pdf._id} pdf={pdf} />
                  ))}
                </div>
                <div className="mt-6">
                  <AdminPager
                    page={page}
                    totalPages={pages}
                    onPageChange={(p) => {
                      setSearch({ ...search, page: p > 1 ? p : undefined });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                </div>
              </>
            )}
          </main>
        </div>
      </div>
    </SiteShell>
  );
}
