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
import { MiniKeyboard } from "@/components/brand/MiniKeyboard";
import { AdminPager } from "@/components/admin/AdminPager";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  LANGUAGES,
  LANGUAGE_GLYPHS,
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

export const Route = createFileRoute("/typing-test")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const page = Number(search.page);
    return { ...parseTypingSearch(search), ...(page > 1 ? { page: Math.floor(page) } : {}) };
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps, context: { queryClient } }) =>
    prefetchPageData(queryClient, [typingListQuery(deps)]),
  head: () =>
    withCanonical("/typing-test", {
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

  // Per-language counts for the language cards (the whole catalogue is small).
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
    { label: "All languages" },
    ...LANGUAGES.map((l) => ({ value: l, label: LANGUAGE_LABELS[l] })),
  ];

  return (
    <SiteShell>
      <div className="container mx-auto px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Typing Test" }]} />

        {/* Typing lab header: the language cards double as the language filter. */}
        <section className="surface-ink relative mt-6 overflow-hidden rounded-[32px] px-6 py-10 md:px-10 md:py-12">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07] invert mask-fade-radial"
          />
          <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <div className="eyebrow text-brand-lime">Typing lab</div>
              <h1 className="type-display-lg mt-3 text-white">
                Practise at exam speed<span className="animate-caret text-brand-lime">_</span>
              </h1>
              <p className="mt-4 max-w-md text-white/60">
                Real exam passages with live WPM, accuracy and a full error review — in English,{" "}
                <span lang="hi">हिन्दी</span> and <span lang="bn">বাংলা</span>.
              </p>
              <div className="relative mt-7 max-w-md">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50" />
                <input
                  value={qInput}
                  onChange={(e) => setQInput(e.target.value)}
                  placeholder="Search by title or exam…"
                  aria-label="Search typing tests"
                  className="h-12 w-full rounded-2xl border border-white/10 bg-white/5 pl-11 pr-4 text-sm text-white outline-none placeholder:text-white/40 focus:border-brand-lime/50 focus:ring-4 focus:ring-brand-lime/10"
                />
              </div>
            </div>
            <MiniKeyboard
              language={search.language ?? "en"}
              layout={search.language === "hi" ? "remington_gail" : undefined}
              tone="dark"
              accent="#ffffff"
              className="hidden p-4 lg:block"
            />
          </div>

          <div
            className="relative mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4"
            role="tablist"
            aria-label="Language"
          >
            {tabs.map((t) => {
              const active = search.language === t.value;
              const n = t.value ? langCounts[t.value] : allTests.length;
              return (
                <button
                  key={t.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSearch({ ...search, language: t.value, page: undefined })}
                  className={cn(
                    "group rounded-2xl border p-4 text-left transition",
                    active
                      ? "border-brand-lime/60 bg-white/10"
                      : "border-white/10 bg-white/[0.03] hover:bg-white/[0.07]",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="font-display text-2xl font-extrabold text-white"
                      lang={t.value}
                    >
                      {t.value ? LANGUAGE_GLYPHS[t.value] : "All"}
                    </span>
                    {active && <span className="h-2 w-2 rounded-full bg-brand-lime" />}
                  </div>
                  <div className="mt-2 text-sm font-medium text-white" lang={t.value}>
                    {t.label}
                  </div>
                  <div className="text-xs text-white/50">
                    {allTests.length ? `${n ?? 0} tests` : " "}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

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
