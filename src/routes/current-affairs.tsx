import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowDownUp,
  ArrowUpRight,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ArticleImage } from "@/components/site/ArticleImage";
import { useCurrentAffairsBookmarks } from "@/hooks/use-current-affairs-bookmarks";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import * as currentAffairsService from "@/services/currentAffairsService";
import { unwrapList } from "@/lib/api-unwrap";
import { useSiteStats } from "@/hooks/use-site-stats";
import { formatCount } from "@/lib/stats";
import { DETAIL_STALE_MS, prefetchPageData, withCanonical } from "@/lib/page-meta";

// Public endpoint as of 2026-07-28 — no auth needed. List cards only, without
// each article's full text. Loaded by the route loader too, so the server sends the page filled in
// (lib/page-meta.ts).
const articlesQuery = queryOptions({
  queryKey: ["public-current-affairs"],
  queryFn: () => currentAffairsService.getCurrentAffairs({ limit: 100, fields: "summary" }),
  staleTime: DETAIL_STALE_MS,
});

export const Route = createFileRoute("/current-affairs")({
  loader: ({ context: { queryClient } }) => prefetchPageData(queryClient, [articlesQuery]),
  head: () =>
    withCanonical("/current-affairs", {
      meta: [
        { title: "Current Affairs - SSC, Banking, UPSC | Testopy" },
        {
          name: "description",
          content:
            "Stay updated with the latest current affairs for SSC, Banking, Railways, UPSC, State PSC, Defence and other government exams.",
        },
        { property: "og:title", content: "Latest Current Affairs - Testopy" },
        {
          property: "og:description",
          content: "Daily news, categories and trending topics for government exam aspirants.",
        },
      ],
    }),
  component: CADashboard,
});

// Category is free text on the backend. Names that are Indian states / UTs
// are grouped as "State news"; everything else is a topic.
const STATES = new Set(
  [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Andaman and Nicobar Islands",
    "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi",
    "Jammu and Kashmir",
    "Ladakh",
    "Lakshadweep",
    "Puducherry",
  ].map((s) => s.toLowerCase()),
);
const isState = (c: string) => STATES.has((c ?? "").toLowerCase());

const TOPIC_TONES = ["#2563eb", "#7c3aed", "#16b978", "#f59e0b", "#f43f5e", "#0ea5b7", "#4f46e5"];
function toneFor(cat: string) {
  let h = 0;
  for (let i = 0; i < (cat ?? "").length; i++) h = (h * 31 + cat.charCodeAt(i)) >>> 0;
  return TOPIC_TONES[h % TOPIC_TONES.length];
}

const PAGE = 12;
type Article = {
  _id: string;
  title: string;
  image?: string;
  category: string;
  date: string;
  summary?: string;
};
const fmtDate = (d: string) => format(new Date(d), "d MMM yyyy");

function CADashboard() {
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<"latest" | "oldest">("latest");
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const q = useDebouncedValue(query.trim(), 300);
  const railRef = useRef<HTMLDivElement>(null);
  const { isBookmarked, toggleBookmark, bookmarkedIds } = useCurrentAffairsBookmarks();

  // The latest 100 (server-rendered) drive the front page and topic list.
  const { data: caRes } = useQuery(articlesQuery);
  const ca = unwrapList<Article>(caRes);

  // A topic or a search asks the server, so results aren't limited to the latest 100.
  const filteredMode = category !== "All" || q.length > 1;
  const { data: filteredRes, isFetching } = useQuery({
    queryKey: ["public-current-affairs", category, q],
    queryFn: () =>
      currentAffairsService.getCurrentAffairs({
        limit: 100,
        fields: "summary",
        ...(category !== "All" ? { category } : {}),
        ...(q.length > 1 ? { q } : {}),
      }),
    enabled: filteredMode,
    placeholderData: keepPreviousData,
    staleTime: DETAIL_STALE_MS,
  });

  // Backend `category` is free text, no fixed enum — derive the lists from the data.
  const { topics, states } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of ca) if (a.category) counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
    const all = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    return { topics: all.filter(([c]) => !isState(c)), states: all.filter(([c]) => isState(c)) };
  }, [ca]);

  const source = filteredMode ? unwrapList<Article>(filteredRes) : ca;
  const list = useMemo(() => {
    let l = savedOnly ? source.filter((a) => bookmarkedIds.includes(a._id)) : source;
    l = [...l].sort((a, b) => {
      const diff = +new Date(b.date) - +new Date(a.date);
      return sort === "latest" ? diff : -diff;
    });
    return l;
  }, [source, savedOnly, bookmarkedIds, sort]);

  // No `is_featured` field on the real model — the front page leads with the most recent items.
  const frontPage = !filteredMode && !savedOnly && sort === "latest";
  const lead = frontPage ? ca[0] : undefined;
  const rail = frontPage ? ca.slice(1, 11) : [];
  const feed = frontPage ? list.slice(11) : list;
  const visibleFeed = feed.slice(0, shown);

  // Counted by the backend over every published article (GET /api/stats),
  // not just the page of articles loaded here.
  const { data: siteStats } = useSiteStats();
  const caStats = siteStats?.currentAffairs;

  const choose = (c: string) => {
    setCategory(c);
    setShown(PAGE);
  };
  const scrollRail = (dir: 1 | -1) =>
    railRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });

  return (
    <SiteShell>
      <div className="container mx-auto px-4 pb-16 pt-6 lg:px-6">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Current Affairs" }]} />

        {/* Masthead */}
        <header className="mt-8 border-b-2 border-foreground pb-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="eyebrow text-primary">{format(new Date(), "EEEE, d MMMM yyyy")}</div>
              <h1 className="type-display-xl mt-3">Current Affairs</h1>
              <p className="mt-3 max-w-xl text-muted-foreground">
                Exam-relevant news, organised by topic and state - updated daily for SSC, Banking,
                Railways, UPSC and State PSC aspirants.
              </p>
            </div>
            <dl className="grid grid-cols-4 gap-px overflow-hidden rounded-2xl border border-border bg-border text-center">
              {[
                { v: caStats?.total, l: "Articles" },
                { v: caStats?.daysCovered, l: "Days" },
                { v: caStats?.topics, l: "Topics" },
                { v: caStats?.addedToday, l: "Today" },
              ].map((s) => (
                <div key={s.l} className="bg-card px-4 py-3 md:px-6">
                  <dd className="font-display text-xl font-extrabold tabular md:text-2xl">
                    {formatCount(s.v)}
                  </dd>
                  <dt className="text-[11px] text-muted-foreground">{s.l}</dt>
                </div>
              ))}
            </dl>
          </div>
        </header>

        {/* Toolbar: search, sort, saved */}
        <div className="sticky top-16 z-20 -mx-4 border-b border-border bg-background/85 px-4 py-3 backdrop-blur-xl lg:top-[72px] lg:mx-0 lg:px-0">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative md:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShown(PAGE);
                }}
                placeholder="Search news…"
                aria-label="Search current affairs"
                className="h-10 w-full rounded-full border border-border bg-card pl-10 pr-9 text-sm outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
              {["All", ...topics.map(([c]) => c)].map((c) => (
                <button
                  key={c}
                  onClick={() => choose(c)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition",
                    category === c
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={() => setSort((s) => (s === "latest" ? "oldest" : "latest"))}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium"
              >
                <ArrowDownUp className="h-3.5 w-3.5" />{" "}
                {sort === "latest" ? "Latest first" : "Oldest first"}
              </button>
              <button
                onClick={() => setSavedOnly((v) => !v)}
                aria-pressed={savedOnly}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition",
                  savedOnly
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card",
                )}
              >
                <Bookmark className={cn("h-3.5 w-3.5", savedOnly && "fill-current")} /> Saved
                {bookmarkedIds.length > 0 && (
                  <span className="tabular">({bookmarkedIds.length})</span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Front page: lead story + top stories rail */}
        {lead && (
          <section className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_1fr]">
            <div className="relative">
              <Link
                to="/current-affairs/$id"
                params={{ id: lead._id }}
                className="group relative block overflow-hidden rounded-3xl"
              >
                <ArticleImage
                  image={lead.image}
                  alt={lead.title}
                  className="aspect-[16/10] w-full transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                  <span
                    className="rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                    style={{ background: toneFor(lead.category) }}
                  >
                    {lead.category}
                  </span>
                  <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight text-white text-balance md:text-4xl">
                    {lead.title}
                  </h2>
                  <div className="mt-3 text-sm text-white/70">{fmtDate(lead.date)}</div>
                </div>
              </Link>
              <BookmarkButton
                saved={isBookmarked(lead._id)}
                onToggle={() => toggleBookmark(lead._id)}
                className="absolute right-4 top-4 bg-white/90 text-ink"
              />
            </div>

            <div className="flex flex-col">
              <div className="eyebrow mb-3 text-muted-foreground">Also making news</div>
              <div className="flex flex-1 flex-col divide-y divide-border">
                {rail.slice(0, 4).map((a, i) => (
                  <Link
                    key={a._id}
                    to="/current-affairs/$id"
                    params={{ id: a._id }}
                    className="group flex gap-4 py-4 first:pt-0"
                  >
                    <span className="font-display text-3xl font-extrabold text-muted-foreground/30 tabular transition group-hover:text-primary">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-[11px] font-semibold uppercase tracking-wider"
                        style={{ color: toneFor(a.category) }}
                      >
                        {a.category}
                      </div>
                      <h3 className="mt-1 font-display font-bold leading-snug line-clamp-2 group-hover:text-primary">
                        {a.title}
                      </h3>
                      <div className="mt-1 text-xs text-muted-foreground">{fmtDate(a.date)}</div>
                    </div>
                    <ArticleImage image={a.image} alt="" className="h-16 w-20 rounded-xl" />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {rail.length > 4 && (
          <section className="mt-12">
            <div className="flex items-end justify-between">
              <h2 className="font-display text-2xl font-bold">Top stories</h2>
              <div className="flex gap-2">
                <Button
                  size="icon"
                  variant="outline"
                  className="h-9 w-9 rounded-full"
                  onClick={() => scrollRail(-1)}
                  aria-label="Previous stories"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-9 w-9 rounded-full"
                  onClick={() => scrollRail(1)}
                  aria-label="More stories"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div
              ref={railRef}
              className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 lg:mx-0 lg:scroll-px-0 lg:px-0"
            >
              {rail.slice(4).map((a) => (
                <div key={a._id} className="relative w-72 shrink-0 snap-start">
                  <BookmarkButton
                    saved={isBookmarked(a._id)}
                    onToggle={() => toggleBookmark(a._id)}
                    className="absolute right-3 top-3 z-10 bg-white/90 text-ink"
                  />
                  <Link to="/current-affairs/$id" params={{ id: a._id }} className="group block">
                    <div className="relative overflow-hidden rounded-2xl">
                      <ArticleImage
                        image={a.image}
                        alt={a.title}
                        className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div
                      className="mt-3 text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: toneFor(a.category) }}
                    >
                      {a.category}
                    </div>
                    <h3 className="mt-1 font-display font-bold leading-snug line-clamp-2 group-hover:text-primary">
                      {a.title}
                    </h3>
                    <div className="mt-1 text-xs text-muted-foreground">{fmtDate(a.date)}</div>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Feed + sidebar */}
        <section className="mt-12 grid gap-10 lg:grid-cols-[1fr_300px]">
          <div className="min-w-0">
            <div className="flex items-baseline justify-between border-b border-border pb-3">
              <h2 className="font-display text-2xl font-bold">
                {savedOnly
                  ? "Saved stories"
                  : q.length > 1
                    ? `Results for “${q}”`
                    : category !== "All"
                      ? category
                      : "Latest updates"}
              </h2>
              <span className="text-xs text-muted-foreground">
                {isFetching && filteredMode ? "Loading…" : `${feed.length} stories`}
              </span>
            </div>

            {isFetching && filteredMode && list.length === 0 ? (
              <div className="mt-4 space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-28 rounded-2xl" />
                ))}
              </div>
            ) : visibleFeed.length === 0 ? (
              <div className="mt-6 grid place-items-center rounded-3xl border border-dashed border-border px-6 py-16 text-center">
                <p className="font-display text-lg font-semibold">
                  {savedOnly ? "No saved stories yet" : "No stories found"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {savedOnly
                    ? "Tap the bookmark on any story to keep it here."
                    : "Try another topic or a different search."}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {visibleFeed.map((a) => (
                  <li
                    key={a._id}
                    className="group relative grid grid-cols-[1fr_auto] gap-4 py-5 sm:grid-cols-[150px_1fr_auto] sm:items-center"
                  >
                    <ArticleImage
                      image={a.image}
                      alt=""
                      className="hidden aspect-[16/10] w-full rounded-xl sm:block"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider">
                        <span style={{ color: toneFor(a.category) }}>{a.category}</span>
                        <span className="text-muted-foreground/60">·</span>
                        <span className="font-medium normal-case tracking-normal text-muted-foreground">
                          {fmtDate(a.date)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-bold leading-snug">
                        <Link
                          to="/current-affairs/$id"
                          params={{ id: a._id }}
                          className="after:absolute after:inset-0 group-hover:text-primary"
                        >
                          {a.title}
                        </Link>
                      </h3>
                      {a.summary && (
                        <p className="mt-1.5 text-sm text-muted-foreground line-clamp-2">
                          {a.summary}
                        </p>
                      )}
                    </div>
                    <BookmarkButton
                      saved={isBookmarked(a._id)}
                      onToggle={() => toggleBookmark(a._id)}
                      className="relative z-10 self-start border border-border bg-card"
                    />
                  </li>
                ))}
              </ul>
            )}

            {feed.length > shown && (
              <div className="mt-6 text-center">
                <Button
                  variant="outline"
                  className="rounded-full px-6"
                  onClick={() => setShown((n) => n + PAGE)}
                >
                  Load more stories
                </Button>
              </div>
            )}
          </div>

          <aside className="space-y-6 lg:sticky lg:top-40 lg:self-start">
            <div className="rounded-3xl border border-border bg-card p-5">
              <h3 className="font-display font-bold">Browse by topic</h3>
              <ul className="mt-3 space-y-0.5">
                {topics.slice(0, 12).map(([c, n]) => (
                  <li key={c}>
                    <button
                      onClick={() => choose(c)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-muted",
                        category === c && "bg-muted font-semibold",
                      )}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: toneFor(c) }} />
                      <span className="flex-1 truncate">{c}</span>
                      <span className="text-xs text-muted-foreground tabular">{n}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {states.length > 0 && (
              <div className="rounded-3xl border border-border bg-card p-5">
                <h3 className="flex items-center gap-2 font-display font-bold">
                  <MapPin className="h-4 w-4 text-brand-coral" /> State news
                </h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {states.map(([c]) => (
                    <button
                      key={c}
                      onClick={() => choose(c)}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-xs transition",
                        category === c
                          ? "border-foreground bg-foreground text-background"
                          : "border-border hover:bg-muted",
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Link to="/exams" className="group block rounded-3xl surface-ink p-5">
              <div className="eyebrow text-brand-lime">Practise what you read</div>
              <p className="mt-2 font-display text-lg font-bold text-white">
                Take a free mock test for your exam
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-white/80">
                Find your exam{" "}
                <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          </aside>
        </section>
      </div>
    </SiteShell>
  );
}

function BookmarkButton({
  saved,
  onToggle,
  className,
}: {
  saved: boolean;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
      }}
      aria-label={saved ? "Remove bookmark" : "Bookmark story"}
      aria-pressed={saved}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full shadow-sm transition hover:scale-105",
        className,
      )}
    >
      <Bookmark className={cn("h-4 w-4", saved && "fill-primary text-primary")} />
    </button>
  );
}
