import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, FilePenLine, FileText, Search, type LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/admin/PageHeader";
import { useBreadcrumbs } from "@/components/admin/breadcrumbs";
import { SearchInput } from "@/components/admin/DataCard";
import { EmptyState, ErrorState } from "@/components/admin/EmptyState";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { CMS_TABS, SECTIONS } from "@/lib/cms/registry";
import { useEmailSections } from "@/components/admin/cms/use-email-sections";
import { ADMIN_CONTENT_KEY } from "@/lib/cms/query";
import { sectionMatches } from "@/lib/cms/search";
import type { SectionDef } from "@/lib/cms/types";
import { timeAgo } from "@/lib/notifications";
import { adminListContent, type ContentDoc } from "@/services/contentService";

export const Route = createFileRoute("/admin-dashboard/cms/")({ component: CmsIndex });

// Tabs whose text is edited on another admin screen: a link card at the top.
const LINK_CARDS: Partial<
  Record<string, { to: string; icon: LucideIcon; title: string; text: string }>
> = {
  legal: {
    to: "/admin-dashboard/pages",
    icon: FileText,
    title: "Privacy Policy, Terms & other pages",
    text: "Edit them, or add new pages (e.g. a refund policy), on the Pages screen.",
  },
  seo: {
    to: "/admin-dashboard/seo",
    icon: Search,
    title: "Home page & site-wide defaults",
    text: "Edit them on the SEO screen.",
  },
};

const isEdited = (doc?: ContentDoc) => !!doc && Object.keys(doc.data ?? {}).length > 0;

function CmsIndex() {
  useBreadcrumbs([{ label: "CMS" }]);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ADMIN_CONTENT_KEY,
    queryFn: adminListContent,
  });
  const docs = useMemo(() => new Map((data?.data ?? []).map((d) => [d.key, d])), [data]);
  // Email sections come from the backend (CMS → Emails).
  const emails = useEmailSections();
  const all = useMemo(() => [...SECTIONS, ...emails.sections], [emails.sections]);
  const [tab, setTab] = useState<string>(CMS_TABS[0].id);
  const [search, setSearch] = useState("");

  const matches = useMemo(
    () => all.filter((s) => sectionMatches(s, docs.get(s.key)?.data, search)),
    [all, docs, search],
  );

  const list = (sections: SectionDef[], empty: string, forEmails = false) =>
    isError ? (
      <ErrorState what="site content" onRetry={() => refetch()} />
    ) : forEmails && emails.isError ? (
      <ErrorState what="the emails" onRetry={() => emails.refetch()} />
    ) : isLoading || (forEmails && emails.isLoading) ? (
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    ) : sections.length === 0 ? (
      <EmptyState icon={FilePenLine} title={empty} />
    ) : (
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {sections.map((s) => (
          <SectionRow key={s.key} def={s} doc={docs.get(s.key)} />
        ))}
      </ul>
    );

  return (
    <>
      <PageHeader
        title="CMS"
        description="Edit the text and images shown across the site. Empty fields use the built-in text."
        actions={<SearchInput value={search} onChange={setSearch} placeholder="Search text…" />}
      />

      {search.trim() ? (
        list(matches, `Nothing matches "${search.trim()}"`)
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-4 h-auto flex-wrap justify-start">
            {CMS_TABS.map((t) => (
              <TabsTrigger key={t.id} value={t.id}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {CMS_TABS.map((t) => (
            <TabsContent key={t.id} value={t.id} className="space-y-4">
              {LINK_CARDS[t.id] && <LinkCard {...LINK_CARDS[t.id]!} />}
              {/* A link-card tab with no sections shows just the card. */}
              {!(LINK_CARDS[t.id] && !all.some((s) => s.page === t.id)) &&
                list(
                  all.filter((s) => s.page === t.id),
                  "No sections yet",
                  t.id === "emails",
                )}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </>
  );
}

function SectionRow({ def, doc }: { def: SectionDef; doc?: ContentDoc }) {
  const edited = isEdited(doc);
  const by = doc?.updatedBy?.name || doc?.updatedBy?.email;
  return (
    <li>
      <Link
        to="/admin-dashboard/cms/$key"
        params={{ key: def.key }}
        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{def.label}</span>
            {edited ? (
              <StatusBadge tone="info">Edited</StatusBadge>
            ) : (
              <StatusBadge tone="neutral">Default</StatusBadge>
            )}
          </div>
          {def.description && (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{def.description}</p>
          )}
        </div>
        {doc && (
          <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">
            {by ? `by ${by} · ` : ""}
            {timeAgo(doc.updatedAt)}
          </span>
        )}
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}

function LinkCard({
  to,
  icon: Icon,
  title,
  text,
}: {
  to: string;
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <Link
      to={to as never}
      className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/50"
    >
      <Icon className="size-5 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{text}</p>
      </div>
      <ChevronRight className="size-4 text-muted-foreground" />
    </Link>
  );
}
