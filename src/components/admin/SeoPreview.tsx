// How a page looks in search results and as a shared link. Used by the SEO
// screen (home page and site-wide defaults) and CMS → SEO (other pages).
import { ImageOff } from "lucide-react";
import { SITE_ORIGIN } from "@/lib/page-meta";

const HOST = SITE_ORIGIN.replace("https://", "");

/** `path`: the page's address after the domain, e.g. "/about-us" (none for home). */
export function SearchResultPreview({
  title,
  description,
  path = "",
}: {
  title: string;
  description: string;
  path?: string;
}) {
  return (
    <div className="rounded-md border border-border p-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Search result preview
      </p>
      <p className="truncate text-xs text-muted-foreground">
        {HOST}
        {path && ` › ${path.replace(/^\//, "")}`}
      </p>
      <p className="truncate text-lg text-[#1a0dab] dark:text-[#8ab4f8]">{title}</p>
      <p className="line-clamp-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

/** `image`: the share image's URL, or null for none. `onImageError` fires if it fails to load. */
export function LinkPreview({
  title,
  description,
  image,
  imageBroken,
  onImageError,
}: {
  title: string;
  description: string;
  image: string | null;
  imageBroken?: boolean;
  onImageError?: () => void;
}) {
  return (
    <div className="rounded-md border border-border p-4">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Link preview
      </p>
      <div className="max-w-sm overflow-hidden rounded-lg border border-border bg-muted/30">
        {image && !imageBroken ? (
          <img
            src={image}
            alt=""
            className="aspect-[1.91/1] w-full bg-muted object-cover"
            onError={onImageError}
          />
        ) : (
          <div className="flex aspect-[1.91/1] w-full items-center justify-center bg-muted text-muted-foreground">
            <ImageOff className="h-6 w-6" />
          </div>
        )}
        <div className="space-y-0.5 p-3">
          <p className="truncate text-xs uppercase text-muted-foreground">{HOST}</p>
          <p className="truncate text-sm font-semibold">{title}</p>
          <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      {imageBroken && (
        <p className="mt-2 text-xs text-destructive">This image couldn't be loaded.</p>
      )}
    </div>
  );
}
