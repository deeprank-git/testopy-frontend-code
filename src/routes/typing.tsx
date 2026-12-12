import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Keyboard, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { TypingTestCard } from "@/components/site/typing/TypingTestCard";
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

const PAGE_SIZE = 12;

type Search = TypingSearch & { page?: number };

// Loaded by the route loader too, so the server sends the page filled in
// (lib/page-meta.ts).
const typingListQuery = (search: Search) =>
  queryOptions({
    queryKey: ["public-typing-tests", search],
    queryFn: () => listTypingTests({ ...search, limit: PAGE_SIZE }),
    staleTime: DETAIL_STALE_MS,
  });

export const Route = createFileRoute("/typing")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const page = Number(search.page);
    return { ...parseTypingSearch(search), ...(page > 1 ? { page: Math.floor(page) } : {}) };
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps, context: { queryClient } }) =>
    prefetchPageData(queryClient, [typingListQuery(deps)]),
  head: () =>
    withCanonical("/typing", {
      meta: [
        { title: "Typing Test — English, Hindi (Remington / Inscript) & Bengali | Testopy" },
        {
          name: "description",
          content:
            "Free online typing tests for SSC, court, police and WB exams: English, Hindi Remington GAIL and Inscript, and Bengali Inscript, with exam-style scoring and leaderboards.",
        },
        { property: "og:title", content: "Typing Test — Testopy" },
        {
          property: "og:description",
          content: "Practise typing at exam speed in English, Hindi and Bengali.",
        },
      ],
    }),
  component: TypingListPage,
});

function TypingListPage() {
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

  const tabs: { value?: Language; label: string }[] = [
    { label: "All" },
    ...LANGUAGES.map((l) => ({ value: l, label: LANGUAGE_LABELS[l] })),
  ];

  return (
    <SiteShell>
      <div className="container mx-auto px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Typing Test" }]} />

        <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-2xl font-extrabold md:text-3xl">Typing Test</h1>
              <Keyboard className="h-5 w-5 text-primary" />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Practise at exam speed — English, <span lang="hi">हिन्दी</span> and{" "}
              <span lang="bn">বাংলা</span>
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Search by title or exam…"
              className="pl-9"
              aria-label="Search typing tests"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Language">
          {tabs.map((t) => {
            const active = search.language === t.value;
            return (
              <button
                key={t.label}
                type="button"
                role="tab"
                aria-selected={active}
                lang={t.value}
                onClick={() => setSearch({ ...search, language: t.value, page: undefined })}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-muted",
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="mt-6">
          {isLoading ? (
            <div className="grid gap-5 lg:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="flex gap-4 p-4">
                  <Skeleton className="h-28 w-40 shrink-0" />
                  <div className="flex-1 space-y-3">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-8 w-40" />
                  </div>
                </Card>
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
            <Card className="flex flex-col items-center p-12 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-muted">
                <Keyboard className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="mt-4 font-semibold">No typing tests found</p>
              <p className="mt-1 text-sm text-muted-foreground">Try another language or search.</p>
              {(search.q || search.language) && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => {
                    setQInput("");
                    setSearch({});
                  }}
                >
                  Show all tests
                </Button>
              )}
            </Card>
          ) : (
            <>
              <div className="grid gap-5 lg:grid-cols-2">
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
