import { createFileRoute } from "@tanstack/react-router";
import { robotsTxt, siteOrigin } from "@/lib/seo";

// GET /robots.txt (see lib/seo.ts).
export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(robotsTxt(siteOrigin(request, process.env.SITE_URL)), {
          headers: {
            "content-type": "text/plain; charset=utf-8",
            "cache-control": "public, max-age=3600",
          },
        }),
    },
  },
});
