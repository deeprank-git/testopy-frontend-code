// The root route's "page not found" and "page didn't load" screens. Text:
// admin CMS "system.notFound" / "system.error", prefetched by the root loader.
// These can render outside the QueryClientProvider, so the route reads the
// text with useCachedSiteContent (lib/cms/query.ts), not useSiteContent.
import { Link } from "@tanstack/react-router";
import type { systemError, systemNotFound } from "@/lib/cms/sections/system";
import type { SectionContent } from "@/lib/cms/types";

export function NotFoundView({ content: c }: { content: SectionContent<typeof systemNotFound> }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{c.title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{c.text}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {c.homeLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ErrorView({
  content: c,
  onRetry,
}: {
  content: SectionContent<typeof systemError>;
  onRetry: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{c.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{c.text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={onRetry}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {c.retryLabel}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {c.homeLabel}
          </a>
        </div>
      </div>
    </div>
  );
}
