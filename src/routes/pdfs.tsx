import { createFileRoute, redirect } from "@tanstack/react-router";
import { parsePdfSearch, type PdfSearch } from "@/lib/study-material";

// The library moved to /study-material. Kept so old links and search results still work.
export const Route = createFileRoute("/pdfs")({
  validateSearch: (search: Record<string, unknown>): PdfSearch => parsePdfSearch(search),
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/study-material", search, statusCode: 301 });
  },
});
