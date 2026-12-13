import { QueryClient, dehydrate, hydrate, type DehydratedState } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Server rendering: what route loaders put in the query cache (the public
    // detail pages, see lib/page-meta.ts) is sent with the HTML and restored in
    // the browser, so the page renders with its content and isn't fetched twice.
    // Sent as a JSON string: the cache holds plain API JSON.
    dehydrate: () => ({ queryState: JSON.stringify(dehydrate(queryClient)) }),
    hydrate: (data: { queryState: string }) => {
      hydrate(queryClient, JSON.parse(data.queryState) as DehydratedState);
    },
  });

  return router;
};
