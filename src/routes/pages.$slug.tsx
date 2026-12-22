import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site/SiteShell";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import * as pageService from "@/services/pageService";
import { unwrapItem } from "@/lib/api-unwrap";
import { DETAIL_STALE_MS, loadHeadData, pageHead, pageSeo } from "@/lib/page-meta";
import { PrivacyPolicy } from "@/components/site/PrivacyPolicy";
import { TermsAndConditions } from "@/components/site/TermsAndConditions";
import { RichText } from "@/components/site/RichText";
import { shownBody } from "@/lib/page-content";
import type { ReactNode } from "react";

const pageQuery = (slug: string) =>
  queryOptions({
    queryKey: ["page", slug],
    // A missing (or unpublished) page is null, not an error: errors aren't
    // sent from the server to the browser, so a 404 would render one thing
    // in SSR and "Loading…" while hydrating.
    queryFn: async () => {
      try {
        return await pageService.getPageBySlug(slug);
      } catch (err) {
        if ((err as { response?: { status?: number } })?.response?.status === 404) return null;
        throw err;
      }
    },
    staleTime: DETAIL_STALE_MS,
  });

// Built in to the app: shown when the CMS page is missing, unpublished (the
// public API then returns 404) or empty, so these never go blank.
const BUILT_IN: Record<string, { title: string; Page: () => ReactNode }> = {
  "privacy-policy": { title: "Privacy Policy", Page: () => <PrivacyPolicy /> },
  "terms-and-conditions": { title: "Terms & Conditions", Page: () => <TermsAndConditions /> },
};

export const Route = createFileRoute("/pages/$slug")({
  // Loads the CMS page into the query cache for the page below, and builds the
  // page title from it (lib/page-meta.ts).
  loader: ({ params, context: { queryClient } }) =>
    loadHeadData(async () => {
      const page = unwrapItem<Record<string, unknown>>(
        await queryClient.ensureQueryData({
          ...pageQuery(params.slug),
          revalidateIfStale: true,
        }),
      );
      return shownBody(params.slug, page).kind !== "empty" ? pageSeo(page!) : null;
    }),
  head: ({ loaderData, params }) => {
    const builtIn = BUILT_IN[params.slug];
    return pageHead({
      ...(loaderData?.item ?? { title: builtIn?.title ?? "Testopy" }),
      path: `/pages/${params.slug}`,
      noindex: !builtIn && loaderData?.notFound,
    });
  },
  component: StaticPage,
});

function StaticPage() {
  const { slug } = Route.useParams();
  const builtIn = BUILT_IN[slug];
  const { data: res, isLoading } = useQuery(pageQuery(slug));
  const page = unwrapItem<{ title?: string; content?: unknown; format?: string }>(res);
  // Older records of the built-in pages count as empty (lib/page-content.ts).
  const body = shownBody(slug, page);
  // Built-in pages show their text while the CMS page loads, or if the API is
  // down or slow, and switch only when a usable CMS page arrives.
  const useBuiltIn = builtIn && (isLoading || !page || body.kind === "empty");
  const title = useBuiltIn ? builtIn.title : (page?.title ?? builtIn?.title ?? slug);

  return (
    <SiteShell>
      <div className="container mx-auto px-4 lg:px-6 py-10 max-w-3xl">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: title }]} />
        <Button variant="ghost" size="sm" asChild className="mt-4 -ml-2">
          <Link to="/">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Home
          </Link>
        </Button>

        {isLoading && !builtIn && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}

        {useBuiltIn && (
          <Card className="p-6 lg:p-8 mt-6">
            <builtIn.Page />
          </Card>
        )}

        {!isLoading && !builtIn && (!page || body.kind === "empty") && (
          <Card className="p-8 text-center mt-6">
            <p className="text-sm text-muted-foreground">This page doesn't exist.</p>
          </Card>
        )}

        {!useBuiltIn && page && body.kind !== "empty" && (
          <Card className="p-6 lg:p-8 mt-6">
            <h1 className="text-2xl md:text-3xl font-display font-extrabold">{page.title}</h1>
            {body.kind === "html" ? (
              <RichText html={body.value} className="rich-content mt-5" />
            ) : (
              <div className="mt-5 text-[15px] leading-7 whitespace-pre-line">{body.value}</div>
            )}
          </Card>
        )}
      </div>
    </SiteShell>
  );
}
