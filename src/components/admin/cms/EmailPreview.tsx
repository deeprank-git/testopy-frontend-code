// Preview for CMS → Emails: the backend builds the real email from the form's
// (unsaved) text with sample values (POST /admin/content/emails/:key/preview),
// 400 ms after typing stops. Shown in a sandboxed iframe: no scripts, no
// navigation, no access to the admin page.
import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { previewEmail } from "@/services/contentService";

const DEBOUNCE_MS = 400;

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function EmailPreview({
  sectionKey,
  data,
}: {
  sectionKey: string;
  data: Record<string, unknown>;
}) {
  const body = useDebounced(JSON.stringify(data), DEBOUNCE_MS);
  const {
    data: res,
    isError,
    isFetching,
  } = useQuery({
    queryKey: ["email-preview", sectionKey, body],
    queryFn: () => previewEmail(sectionKey, JSON.parse(body)),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  });
  const preview = res?.data;

  if (isError && !preview)
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Couldn't build the preview. Check your connection and try again.
      </p>
    );
  if (!preview) return <Skeleton className="h-[600px] w-full" />;

  return (
    <div className="space-y-3">
      {preview.unknownPlaceholders.length > 0 && (
        <p className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <span>
            {preview.unknownPlaceholders.map((p) => `{{${p}}}`).join(", ")} can't be filled in, so
            Save will be refused. Use only the placeholders listed above the form.
          </span>
        </p>
      )}
      <div className="rounded-md border border-border px-3 py-2 text-sm">
        <span className="text-muted-foreground">Subject: </span>
        <span className="font-medium">{preview.subject}</span>
      </div>
      <iframe
        title="Email preview"
        sandbox=""
        srcDoc={preview.html}
        className={`h-[600px] w-full rounded-md border border-border bg-white transition-opacity ${isFetching ? "opacity-70" : ""}`}
      />
      <p className="text-xs text-muted-foreground">
        With sample values (code 123456, 10 minutes, a sample message).
      </p>
    </div>
  );
}
