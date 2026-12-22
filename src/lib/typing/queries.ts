import { queryOptions } from "@tanstack/react-query";
import { DETAIL_STALE_MS } from "@/lib/page-meta";
import { getTypingTest } from "@/services/typingService";

// One typing test: read by TypingDetails and loaded by the public route's
// loader (routes/typing-test_.$slug.tsx), so both share the cached copy.
export const typingTestQuery = (slug: string) =>
  queryOptions({
    queryKey: ["typing-test", slug],
    queryFn: () => getTypingTest(slug),
    staleTime: DETAIL_STALE_MS,
  });
