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

const pageQuery = (slug: string) =>
  queryOptions({
    queryKey: ["page", slug],
    queryFn: () => pageService.getPageBySlug(slug),
    staleTime: DETAIL_STALE_MS,
  });

const HARDCODED_TITLES: Record<string, string> = {
  "privacy-policy": "Privacy Policy",
  "terms-and-conditions": "Terms & Conditions",
};

export const Route = createFileRoute("/pages/$slug")({
  // Loads the CMS page into the query cache for the page below, and builds the
  // page title from it (lib/page-meta.ts). Privacy policy and terms are built
  // into the app, so need no fetch.
  loader: ({ params, context: { queryClient } }) =>
    HARDCODED_TITLES[params.slug]
      ? null
      : loadHeadData(async () => {
          const page = unwrapItem<Record<string, unknown>>(
            await queryClient.ensureQueryData({
              ...pageQuery(params.slug),
              revalidateIfStale: true,
            }),
          );
          return page ? pageSeo(page) : null;
        }),
  head: ({ loaderData, params }) =>
    pageHead({
      ...(loaderData?.item ?? { title: HARDCODED_TITLES[params.slug] ?? "Testopy" }),
      path: `/pages/${params.slug}`,
      noindex: loaderData?.notFound,
    }),
  component: StaticPage,
});

function StaticPage() {
  const { slug } = Route.useParams();

  const isPrivacyPolicy = slug === "privacy-policy";
  const isTerms = slug === "terms-and-conditions";
  const isHardcoded = isPrivacyPolicy || isTerms;

  const { data: res, isLoading } = useQuery({
    ...pageQuery(slug),
    enabled: !isHardcoded,
  });
  const page = unwrapItem<any>(res);

  if (isHardcoded) {
    const label = isPrivacyPolicy ? "Privacy Policy" : "Terms & Conditions";
    return (
      <SiteShell>
        <div className="container mx-auto px-4 lg:px-6 py-10 max-w-3xl">
          <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: label }]} />
          <Button variant="ghost" size="sm" asChild className="mt-4 -ml-2">
            <Link to="/"><ArrowLeft className="h-4 w-4 mr-1" />Back to Home</Link>
          </Button>
          <Card className="p-6 lg:p-8 mt-6">
            {isPrivacyPolicy ? <PrivacyPolicy /> : <TermsAndConditions />}
          </Card>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <div className="container mx-auto px-4 lg:px-6 py-10 max-w-3xl">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: page?.title ?? slug }]} />
        <Button variant="ghost" size="sm" asChild className="mt-4 -ml-2">
          <Link to="/"><ArrowLeft className="h-4 w-4 mr-1" />Back to Home</Link>
        </Button>

        {isLoading && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}

        {!isLoading && !page && (
          <Card className="p-8 text-center mt-6">
            <p className="text-sm text-muted-foreground">This page doesn't exist.</p>
          </Card>
        )}

        {page && (
          <Card className="p-6 lg:p-8 mt-6">
            <h1 className="text-2xl md:text-3xl font-display font-extrabold">{page.title}</h1>
            <div className="mt-5 text-[15px] leading-7 whitespace-pre-line">
              {typeof page.content === "string" ? page.content : JSON.stringify(page.content)}
            </div>
          </Card>
        )}
      </div>
    </SiteShell>
  );
}
