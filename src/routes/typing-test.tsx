import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { TypingEmpty, TypingHeading } from "@/components/site/listings/ListingCopy";
import { prefetchSiteContent, useSiteContent } from "@/lib/cms/query";
import { listingsTypingTest } from "@/lib/cms/sections/listings";
import { TypingTestCard, TypingTestCardSkeleton } from "@/components/site/typing/TypingTestCard";
import { AdminPager } from "@/components/admin/AdminPager";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  LANGUAGES,
  LANGUAGE_LABELS,
  parseTypingSearch,
  type Language,
  type TypingSearch,
} from "@/lib/typing/types";
import { listTypingTests } from "@/services/typingService";
import { cn } from "@/lib/utils";
import { DETAIL_STALE_MS, prefetchPageData, withCanonical } from "@/lib/page-meta";
import { seoMeta } from "@/lib/site-seo";
import { cachedSeo } from "@/lib/cms/seo";
import { seoTypingTest } from "@/lib/cms/sections/seo";

const PAGE_SIZE = 12;
const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5";

type Search = TypingSearch & { page?: number };

// Loaded by the route loader too, so the server sends the page filled in
// (lib/page-meta.ts).
const typingListQuery = (search: Search) =>
  queryOptions({
    queryKey: ["public-typing-tests", search],
    queryFn: () => listTypingTests({ ...search, limit: PAGE_SIZE }),
    staleTime: DETAIL_STALE_MS,
  });

export const Route = createFileRoute("/typing-test")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const page = Number(search.page);
    return { ...parseTypingSearch(search), ...(page > 1 ? { page: Math.floor(page) } : {}) };
  },
  loaderDeps: ({ search }) => search,
  loader: async ({ deps, context: { queryClient } }) => {
    await Promise.all([
      prefetchPageData(queryClient, [typingListQuery(deps)]),
      prefetchSiteContent(queryClient, [listingsTypingTest, seoTypingTest]),
    ]);
    return cachedSeo(queryClient, seoTypingTest.key);
  },
  // Search title and description from CMS → SEO when saved (lib/cms/seo.ts).
  head: ({ loaderData }) =>
    withCanonical("/typing-test", {
      meta: seoMeta(loaderData, {
        title: seoTypingTest.fields.title.default,
        description: seoTypingTest.fields.description.default,
        og: {
          title: "Typing Test - Testopy",
          description: "Practise typing at exam speed in English, Hindi and Bengali.",
        },
      }),
    }),
  component: TypingListPage,
});

function TypingListPage() {
  const copy = useSiteContent(listingsTypingTest);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const setSearch = (next: Search) => navigate({ search: next, replace: true });

  const [qInput, setQInput] = useState(search.q ?? "");
  const debouncedQ = useDebouncedValue(qInput, 350);
  useEffect(() => {
    const q = debouncedQ.trim() || undefined;
    if (q !== search.q) setSearch({ ...search, q, page: undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ]);
  useEffect(() => {
    if ((search.q ?? "") !== debouncedQ.trim()) setQInput(search.q ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.q]);

  const { data, isLoading, isError, refetch } = useQuery({
    ...typingListQuery(search),
    placeholderData: keepPreviousData,
  });
  const items = data?.data ?? [];
  const page = data?.page ?? 1;
  const pages = data?.pages ?? 1;
  const total = data?.total ?? 0;
  const firstShown = (page - 1) * PAGE_SIZE + 1;

  // Per-language counts for the language buttons (the whole catalogue is small).
  const { data: allRes } = useQuery({
    queryKey: ["home-typing-tests"],
    queryFn: () => listTypingTests({ limit: 50 }),
    staleTime: DETAIL_STALE_MS,
  });
  const allTests = allRes?.data ?? [];
  const langCounts = Object.fromEntries(
    LANGUAGES.map((l) => [l, allTests.filter((t) => t.language === l).length]),
  );

  const tabs: { value?: Language; label: string }[] = [
    { label: "All" },
    ...LANGUAGES.map((l) => ({ value: l, label: LANGUAGE_LABELS[l] })),
  ];

  return (
    <SiteShell>
      <div className="container mx-auto px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Typing Test" }]} />

        <section className="surface-ink relative mt-6 overflow-hidden rounded-[32px] px-6 py-7 md:px-10 md:py-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07] invert mask-fade-radial"
          />
          <div className="relative grid grid-cols-1 items-end gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
            <div>
              <TypingHeading content={copy} />
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
              <input
                value={qInput}
                onChange={(e) => setQInput(e.target.value)}
                placeholder={copy.searchPlaceholder}
                aria-label="Search typing tests"
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/5 pl-11 pr-4 text-sm text-white outline-none placeholder:text-white/40 focus:border-brand-lime/50 focus:ring-4 focus:ring-brand-lime/10"
              />
            </div>
          </div>

          <div className="relative mt-6 flex flex-wrap gap-2" role="group" aria-label="Language">
            {tabs.map((t) => {
              const active = search.language === t.value;
              const n = t.value ? langCounts[t.value] : allTests.length;
              return (
                <button
                  key={t.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSearch({ ...search, language: t.value, page: undefined })}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold outline-none transition focus-visible:ring-4 focus-visible:ring-white/40",
                    active
                      ? "border-white bg-white text-[#5b2fe0]"
                      : "border-white/10 bg-white/5 text-white hover:border-white/50",
                  )}
                >
                  <span lang={t.value}>{t.label}</span>
                  {allTests.length > 0 && (
                    <span className="text-xs font-medium tabular opacity-80">{n ?? 0}</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-6">
          {isLoading ? (
            <div className={GRID}>
              {Array.from({ length: 6 }).map((_, i) => (
                <TypingTestCardSkeleton key={i} />
              ))}
            </div>
          ) : isError ? (
            <Card className="p-10 text-center">
              <p className="text-sm text-muted-foreground">
                Couldn't load typing tests. Please try again.
              </p>
              <Button variant="outline" className="mt-4" onClick={() => refetch()}>
                Retry
              </Button>
            </Card>
          ) : items.length === 0 ? (
            <TypingEmpty
              content={copy}
              onShowAll={
                search.q || search.language
                  ? () => {
                      setQInput("");
                      setSearch({});
                    }
                  : undefined
              }
            />
          ) : (
            <>
              <p role="status" className="mb-3 text-sm text-muted-foreground">
                Showing {firstShown}–{firstShown + items.length - 1} of {total}{" "}
                {total === 1 ? "test" : "tests"}
              </p>
              <div className={GRID}>
                {items.map((t) => (
                  <TypingTestCard key={t._id} test={t} />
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
        </div>
      </div>
    </SiteShell>
  );
}
