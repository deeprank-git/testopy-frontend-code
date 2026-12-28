import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";
import { SessionToaster } from "@/components/site/SessionToast";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { MaintenanceGate } from "../components/site/MaintenanceGate";
import { NavigationProgress } from "../components/site/NavigationProgress";
import { DEFAULT_OG_IMAGE } from "../lib/page-meta";
import { loadSiteSeo, seoMeta } from "../lib/site-seo";
import { NotFoundView, ErrorView } from "../components/site/SystemPages";
import { prefetchSiteContent, useCachedSiteContent } from "../lib/cms/query";
import { GLOBAL_SECTIONS } from "../lib/cms/sections/global";
import { systemError, systemNotFound } from "../lib/cms/sections/system";

function NotFoundComponent() {
  return <NotFoundView content={useCachedSiteContent(systemNotFound)} />;
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const content = useCachedSiteContent(systemError);
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <ErrorView
      content={content}
      onRetry={() => {
        router.invalidate();
        reset();
      }}
    />
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Site title and description from the admin SEO page (lib/site-seo.ts).
  // Also prefetches the CMS text every page shows (navbar, footer,
  // announcement, system screens), so the server sends the edited copy.
  loader: async ({ context: { queryClient } }) => {
    const [seo] = await Promise.all([
      loadSiteSeo(queryClient),
      prefetchSiteContent(queryClient, GLOBAL_SECTIONS),
    ]);
    return seo;
  },
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "author", content: "Testopy" },
      { property: "og:site_name", content: "Testopy" },
      ...seoMeta(loaderData, {
        title: "Testopy - Government Exam Preparation Platform",
        description:
          "Free mock tests, previous year papers, current affairs and exam alerts for SSC, Banking, Railways, UPSC and more.",
        og: { description: "Your one-stop platform for government job exam preparation." },
      }),
      { property: "og:type", content: "website" },
      // Share image from the admin SEO page, else public/og-image.png; detail
      // pages may set their own.
      { property: "og:image", content: loaderData?.image ?? DEFAULT_OG_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: loaderData?.image ?? DEFAULT_OG_IMAGE },
    ],
    links: [
      { rel: "icon", href: "/docs/testopy-favico.png", type: "image/png" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..800&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Google tag (Tag Manager container), as issued by Google. Lives in the root
// shell so every page gets it exactly once.
const GTM_SRC = "https://www.googletagmanager.com/gtm.js?id=GTM-PLMN9S2H";
const GTM_INIT = `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script async src={GTM_SRC} />
        <script dangerouslySetInnerHTML={{ __html: GTM_INIT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <NavigationProgress />
      <MaintenanceGate>
        <Outlet />
      </MaintenanceGate>
      <Toaster position="top-right" richColors />
      <SessionToaster />
    </QueryClientProvider>
  );
}
