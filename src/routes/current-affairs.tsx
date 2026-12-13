import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Newspaper,
  CalendarDays,
  FolderOpen,
  Sparkles,
  Bookmark,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { TopStoryCard } from "@/components/site/TopStoryCard";
import { ArticleImage } from "@/components/site/ArticleImage";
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
        { title: "Current Affairs — SSC, Banking, UPSC | Testopy" },
        {
          name: "description",
          content:
            "Stay updated with the latest current affairs for SSC, Banking, Railways, UPSC, State PSC, Defence and other government exams.",
        },
        { property: "og:title", content: "Latest Current Affairs — Testopy" },
        {
          property: "og:description",
          content: "Daily news, categories and trending topics for government exam aspirants.",
        },
      ],
    }),
  component: CADashboard,
});

const CAT_TINT: Record<string, { bg: string; text: string }> = {
  Polity: { bg: "bg-violet-100", text: "text-violet-700" },
  Economy: { bg: "bg-amber-100", text: "text-amber-700" },
  "Indian Economy": { bg: "bg-orange-100", text: "text-orange-700" },
  "International Affairs": { bg: "bg-blue-100", text: "text-blue-700" },
  International: { bg: "bg-blue-100", text: "text-blue-700" },
  "Science & Tech": { bg: "bg-cyan-100", text: "text-cyan-700" },
  Environment: { bg: "bg-emerald-100", text: "text-emerald-700" },
  Sports: { bg: "bg-rose-100", text: "text-rose-700" },
  Awards: { bg: "bg-pink-100", text: "text-pink-700" },
  Reports: { bg: "bg-indigo-100", text: "text-indigo-700" },
  National: { bg: "bg-orange-100", text: "text-orange-700" },
};

function tintFor(cat: string) {
  return CAT_TINT[cat] ?? { bg: "bg-primary/10", text: "text-primary" };
}

function CADashboard() {
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<"latest" | "oldest">("latest");
  const [topIndex, setTopIndex] = useState(0);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [showAllNews, setShowAllNews] = useState(false);

  const { data: caRes } = useQuery(articlesQuery);
  const ca = unwrapList<any>(caRes);
  const bookmarkSet = new Set(bookmarkedIds);

  const toggleBookmark = {
    mutate: (id: string) => setBookmarkedIds((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id])),
  };

  // Backend `category` is free text, no fixed enum — derive the tab list
  // from whatever's actually in the data instead of a hardcoded list.
  const CATEGORIES = useMemo(() => ["All", ...Array.from(new Set(ca.map((a: any) => a.category)))], [ca]);

  const filtered = useMemo(() => {
    let list = ca;
    if (category !== "All") list = list.filter((a: any) => a.category === category);
    list = [...list].sort((a: any, b: any) => {
      const diff = +new Date(b.date) - +new Date(a.date);
      return sort === "latest" ? diff : -diff;
    });
    return list;
  }, [ca, category, sort]);

  // No `is_featured` field on the real model — take the most recent items instead.
  const topStories = useMemo(() => ca.slice(0, 10), [ca]);

  const latest = showAllNews ? filtered : filtered.slice(0, 6);

  // Counted by the backend over every published article (GET /api/stats),
  // not just the page of articles loaded here.
  const { data: siteStats } = useSiteStats();
  const caStats = siteStats?.currentAffairs;
  const stats = [
    { value: formatCount(caStats?.total), label: "News Articles", icon: Newspaper, tint: "bg-blue-100 text-blue-600" },
    { value: formatCount(caStats?.daysCovered), label: "Days Covered", icon: CalendarDays, tint: "bg-emerald-100 text-emerald-600" },
    { value: formatCount(caStats?.topics), label: "Topics", icon: FolderOpen, tint: "bg-amber-100 text-amber-600" },
    { value: formatCount(caStats?.addedToday), label: "Added Today", icon: Sparkles, tint: "bg-violet-100 text-violet-600" },
  ];

  // trending / streak computed here previously — unused now that the
  // Trending Topics and Streak cards below are commented out.
  const visibleTop = topStories.slice(topIndex, topIndex + 5);

  return (
    <SiteShell>
      <div className="container mx-auto px-4 lg:px-6 pt-6 pb-16">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Current Affairs" }]} />

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mt-6 space-y-5">
          {/* Header + Stats */}
          <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-5">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-display font-extrabold">Current Affairs</h1>
                <Newspaper className="h-5 w-5 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground mt-1 max-w-md">
                Stay updated with the latest current affairs for all government exams.
              </p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 xl:max-w-3xl xl:flex-1">
              {stats.map((s) => (
                <motion.div key={s.label} whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
                  <Card className="p-3 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow">
                    <div className={cn("h-11 w-11 rounded-xl grid place-items-center", s.tint)}>
                      <s.icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-lg leading-tight">{s.value}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{s.label}</div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Category tabs */}
          <Card className="p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((c) => {
                const active = category === c;
                return (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={cn(
                      "px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
                      active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Main grid */}
          <div className="space-y-5 min-w-0">
              {/* Top Stories */}
              <Card className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display font-bold flex items-center gap-2">
                    <span className="h-4 w-1 bg-primary rounded-full" /> Top Stories
                  </h3>
                  <div className="flex items-center gap-1">
                    <Button size="icon" variant="outline" className="h-7 w-7" disabled={topIndex === 0} onClick={() => setTopIndex((i) => Math.max(0, i - 1))}>
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="outline" className="h-7 w-7" disabled={topIndex + 5 >= topStories.length} onClick={() => setTopIndex((i) => i + 1)}>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {visibleTop.map((a: any) => (
                    <TopStoryCard
                      key={a._id}
                      article={a}
                      tint={tintFor(a.category)}
                      to="/current-affairs/$id"
                      isBookmarked={bookmarkSet.has(a._id)}
                      onToggleBookmark={(id) => toggleBookmark.mutate(id)}
                    />
                  ))}
                  {visibleTop.length === 0 && (
                    <div className="col-span-full text-center text-sm text-muted-foreground py-10">No stories yet.</div>
                  )}
                </div>
              </Card>

              {/* Latest Updates */}
              <Card className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display font-bold flex items-center gap-2">
                    <span className="h-4 w-1 bg-primary rounded-full" /> Latest Updates
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">Sort by:</span>
                    <Select value={sort} onValueChange={(v: any) => setSort(v)}>
                      <SelectTrigger className="h-7 w-32 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="latest">Latest First</SelectItem>
                        <SelectItem value="oldest">Oldest First</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="divide-y divide-border">
                  {latest.map((a: any) => {
                    const t = tintFor(a.category);
                    return (
                      <motion.div key={a._id} whileHover={{ x: 2 }} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                        <ArticleImage image={a.image} alt={a.title} className="h-14 w-20 rounded-lg" />
                        <Link to="/current-affairs/$id" params={{ id: a._id }} className="flex-1 min-w-0">
                          <Badge className={cn("text-[10px] border-transparent mb-1", t.bg, t.text)}>{a.category}</Badge>
                          <h4 className="text-sm font-semibold leading-snug hover:text-primary">{a.title}</h4>
                          {a.summary && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{a.summary}</p>}
                        </Link>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="text-[11px] text-muted-foreground">{format(new Date(a.date), "dd MMM yyyy")}</span>
                          <button onClick={() => toggleBookmark.mutate(a._id)} className="text-muted-foreground hover:text-primary">
                            <Bookmark className={cn("h-4 w-4", bookmarkSet.has(a._id) && "fill-primary text-primary")} />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                  {latest.length === 0 && (
                    <div className="text-center text-sm text-muted-foreground py-10">No updates yet.</div>
                  )}
                </div>
                {filtered.length > latest.length && (
                  <div className="text-center mt-3 pt-3 border-t border-border">
                    <button onClick={() => setShowAllNews(true)} className="text-sm text-primary font-medium hover:underline">View All News</button>
                  </div>
                )}
              </Card>
          </div>
        </motion.div>
      </div>
    </SiteShell>
  );
}
