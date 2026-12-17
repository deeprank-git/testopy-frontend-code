import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Command as Cmdk } from "cmdk";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowRight,
  CornerDownLeft,
  FileText,
  Keyboard,
  Layers,
  Loader2,
  Newspaper,
  NotebookPen,
  Search,
  type LucideIcon,
} from "lucide-react";
import * as searchService from "@/services/searchService";
import * as testSeriesService from "@/services/testSeriesService";
import * as currentAffairsService from "@/services/currentAffairsService";
import { getToken } from "@/lib/auth-store";
import { unwrapList } from "@/lib/api-unwrap";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { CategoryGlyph } from "@/components/brand/category-visuals";
import { cn } from "@/lib/utils";

// Site-wide search palette (⌘K / Ctrl+K, or "/" outside a text field).
// Signed in: GET /api/search (exams, tests, current affairs, grouped
// server-side). That endpoint requires a login, so signed-out visitors search
// the public exam catalogue (same cached query as the homepage) and the public
// current-affairs search instead. The empty state offers quick destinations.

type SearchData = {
  categories?: { _id: string; name: string; slug?: string }[];
  tests?: { _id: string; title?: string; name?: string; duration?: number }[];
  testSeries?: { _id: string; name: string; description?: string }[];
  currentAffairs?: { _id: string; title: string; category?: string; date?: string }[];
};

const QUICK: { label: string; hint: string; icon: LucideIcon; to: string }[] = [
  { label: "All exams", hint: "Browse every exam by category", icon: Layers, to: "/exams" },
  {
    label: "Current affairs",
    hint: "Daily news for exam prep",
    icon: Newspaper,
    to: "/current-affairs",
  },
  { label: "Study material", hint: "Papers, notes and PDFs", icon: FileText, to: "/study-material" },
  { label: "Typing tests", hint: "English, Hindi and Bengali", icon: Keyboard, to: "/typing-test" },
  {
    label: "Mock tests",
    hint: "Full-length practice tests",
    icon: NotebookPen,
    to: "/dashboard/mock-tests",
  },
];

export const ITEM =
  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm outline-none data-[selected=true]:bg-primary-soft data-[selected=true]:text-foreground";
export const GROUP =
  "px-2 pb-2 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.12em] [&_[cmdk-group-heading]]:text-muted-foreground";

/**
 * The search pill in the dashboard top bar (and an icon button on small
 * screens). Shared by the student dashboard and the admin panel.
 */
export function SearchTrigger({
  onOpen,
  label = "Search exams, tests, current affairs…",
}: {
  onOpen: () => void;
  label?: string;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className="hidden h-10 max-w-md flex-1 items-center gap-2 rounded-full border border-border bg-muted/50 px-4 text-sm text-muted-foreground transition hover:border-primary/40 hover:text-foreground md:flex"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">{label}</span>
        <kbd className="rounded-md border border-border bg-background px-1.5 py-0.5 text-[10.5px] font-semibold">
          ⌘K
        </kbd>
      </button>
      <button
        type="button"
        onClick={onOpen}
        aria-label="Search"
        className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted md:hidden"
      >
        <Search className="h-5 w-5" />
      </button>
    </>
  );
}

export function useSearchHotkey(setOpen: (fn: (v: boolean) => boolean) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setOpen(() => true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
}

export function CommandSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const q = useDebouncedValue(query.trim(), 220);
  const enabled = open && q.length > 1;

  const queryClient = useQueryClient();
  const signedIn = typeof window !== "undefined" && !!getToken();

  const { data, isFetching } = useQuery({
    queryKey: ["nav-search", signedIn ? "auth" : "public", q],
    queryFn: async (): Promise<{ data: SearchData }> => {
      if (signedIn) return searchService.search(q);
      const needle = q.toLowerCase();
      const [seriesRes, caRes] = await Promise.all([
        queryClient.fetchQuery({
          queryKey: ["home-series"],
          queryFn: () =>
            testSeriesService.getTestSeries({
              isPublished: true,
              isActive: true,
              fields: "summary",
            }),
          staleTime: 5 * 60_000,
        }),
        currentAffairsService.getCurrentAffairs({ q, limit: 5, fields: "summary" }),
      ]);
      const series = unwrapList<{ _id: string; name: string; description?: string }>(seriesRes);
      return {
        data: {
          testSeries: series.filter((s) => s.name?.toLowerCase().includes(needle)).slice(0, 6),
          currentAffairs: unwrapList<NonNullable<SearchData["currentAffairs"]>[number]>(caRes),
        },
      };
    },
    enabled,
    retry: false,
    staleTime: 30_000,
  });
  const res = (enabled ? data?.data : undefined) as SearchData | undefined;

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = (fn: () => void) => {
    onOpenChange(false);
    fn();
  };

  const hasResults =
    !!res &&
    (res.testSeries?.length ?? 0) +
      (res.tests?.length ?? 0) +
      (res.currentAffairs?.length ?? 0) +
      (res.categories?.length ?? 0) >
      0;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover shadow-float data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98] data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
        >
          <DialogPrimitive.Title className="sr-only">Search Testopy</DialogPrimitive.Title>
          <Cmdk shouldFilter={false} loop className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-border px-4">
              {isFetching ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-primary" />
              ) : (
                <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
              )}
              <Cmdk.Input
                autoFocus
                value={query}
                onValueChange={setQuery}
                placeholder="Search exams, mock tests, current affairs…"
                className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
              />
              <kbd className="hidden sm:inline-flex h-6 items-center rounded-md border border-border bg-muted px-1.5 text-[11px] font-medium text-muted-foreground">
                Esc
              </kbd>
            </div>

            <Cmdk.List className="max-h-[60vh] overflow-y-auto overscroll-contain py-1">
              {!enabled && (
                <Cmdk.Group heading="Jump to" className={GROUP}>
                  {QUICK.map(({ label, hint, icon: Icon, to }) => (
                    <Cmdk.Item
                      key={to}
                      value={to}
                      onSelect={() => go(() => navigate({ to: to as never }))}
                      className={ITEM}
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-muted text-primary">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="flex-1">
                        <span className="block font-medium">{label}</span>
                        <span className="block text-xs text-muted-foreground">{hint}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Cmdk.Item>
                  ))}
                </Cmdk.Group>
              )}

              {enabled && !isFetching && !hasResults && (
                <div className="px-6 py-12 text-center">
                  <p className="font-display font-semibold">No matches for “{q}”</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try an exam name like “SSC CGL” or a topic.
                  </p>
                </div>
              )}

              {res?.testSeries && res.testSeries.length > 0 && (
                <Cmdk.Group heading="Exams" className={GROUP}>
                  {res.testSeries.map((r) => (
                    <Cmdk.Item
                      key={r._id}
                      value={`exam-${r._id}`}
                      onSelect={() =>
                        go(() =>
                          navigate({
                            to: "/exams/$id",
                            params: { id: r._id },
                            search: { name: r.name, description: r.description } as never,
                          }),
                        )
                      }
                      className={ITEM}
                    >
                      <CategoryGlyph name={r.name} className="h-9 w-9 rounded-lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{r.name}</span>
                        {r.description && (
                          <span className="block truncate text-xs text-muted-foreground">
                            {r.description}
                          </span>
                        )}
                      </span>
                    </Cmdk.Item>
                  ))}
                </Cmdk.Group>
              )}

              {res?.tests && res.tests.length > 0 && (
                <Cmdk.Group heading="Tests" className={GROUP}>
                  {res.tests.map((r) => (
                    <Cmdk.Item
                      key={r._id}
                      value={`test-${r._id}`}
                      onSelect={() =>
                        go(() =>
                          navigate({ to: "/test/$testId/instructions", params: { testId: r._id } }),
                        )
                      }
                      className={ITEM}
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-violet/10 text-brand-violet">
                        <NotebookPen className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {r.title ?? r.name}
                      </span>
                      {r.duration ? (
                        <span className="text-xs text-muted-foreground">{r.duration} min</span>
                      ) : null}
                    </Cmdk.Item>
                  ))}
                </Cmdk.Group>
              )}

              {res?.currentAffairs && res.currentAffairs.length > 0 && (
                <Cmdk.Group heading="Current affairs" className={GROUP}>
                  {res.currentAffairs.map((r) => (
                    <Cmdk.Item
                      key={r._id}
                      value={`ca-${r._id}`}
                      onSelect={() =>
                        go(() => navigate({ to: "/current-affairs/$id", params: { id: r._id } }))
                      }
                      className={ITEM}
                    >
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-green/10 text-brand-green">
                        <Newspaper className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{r.title}</span>
                        {r.category && (
                          <span className="block text-xs text-muted-foreground">{r.category}</span>
                        )}
                      </span>
                    </Cmdk.Item>
                  ))}
                </Cmdk.Group>
              )}

              {enabled && hasResults && (
                <Cmdk.Group className={GROUP}>
                  <Cmdk.Item
                    value="see-all"
                    onSelect={() => go(() => navigate({ to: "/exams", search: { q } as never }))}
                    className={cn(ITEM, "text-primary")}
                  >
                    <Search className="h-4 w-4" /> See all exams matching “{q}”
                  </Cmdk.Item>
                </Cmdk.Group>
              )}
            </Cmdk.List>

            <div className="hidden sm:flex items-center gap-4 border-t border-border bg-muted/40 px-4 py-2.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <kbd className="rounded border border-border bg-background px-1">↑</kbd>
                <kbd className="rounded border border-border bg-background px-1">↓</kbd> navigate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="rounded border border-border bg-background px-1">
                  <CornerDownLeft className="inline h-3 w-3" />
                </kbd>{" "}
                open
              </span>
              <span className="ml-auto">⌘K to open anywhere</span>
            </div>
          </Cmdk>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
