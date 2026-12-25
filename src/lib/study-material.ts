// Helpers for the public PDF library (/pdfs): URL search-param handling and
// display formatting. Kept pure so they're unit-testable without a DOM.

export const PDF_PAGE_SIZE = 12;

export const PDF_CONTENT_TYPES = [
  { value: "pyq", label: "PYQs (Previous Year)" },
  { value: "mock_test", label: "Mock Tests" },
  { value: "practice_set", label: "Practice Sets" },
  { value: "notes", label: "Notes" },
  { value: "current_affairs", label: "Current Affairs" },
  { value: "syllabus", label: "Syllabus" },
  { value: "other", label: "Other" },
] as const;

export const PDF_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "bn", label: "Bengali" },
] as const;

export const PDF_SORTS = [
  { value: "latest", label: "Latest" },
  { value: "downloads", label: "Most downloaded" },
  { value: "views", label: "Most viewed" },
] as const;

export type PdfSort = (typeof PDF_SORTS)[number]["value"];
export type PdfFilterKey = "category" | "subCategory" | "contentType" | "language" | "year";

export type PdfSearch = {
  q?: string;
  category?: string;
  subCategory?: string;
  contentType?: string;
  language?: string;
  year?: number;
  sort?: PdfSort;
  page?: number;
};

export type FacetOption = { value: string; label: string; count: number };
export type PdfFacets = Record<PdfFilterKey, FacetOption[]>;

export type PdfItem = {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  category?: { _id: string; name: string; slug?: string } | null;
  subCategory?: string;
  contentType: string;
  language: string;
  year?: number | null;
  file: { url: string; size?: number; pages?: number | null; originalName?: string };
  thumbnail?: string;
  tags?: string[];
  isFeatured?: boolean;
  isActive?: boolean;
  isArchived?: boolean;
  views?: number;
  downloads?: number;
  createdAt: string;
};

export type PdfListResponse = {
  data: PdfItem[];
  total: number;
  page: number;
  pages: number;
  facets?: PdfFacets;
};

const isOption = <T extends readonly { value: string }[]>(
  list: T,
  v: unknown,
): v is T[number]["value"] => typeof v === "string" && list.some((o) => o.value === v);

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const posInt = (v: unknown) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

export function parsePdfSearch(raw: Record<string, unknown>): PdfSearch {
  const out: PdfSearch = {};
  const q = str(raw.q);
  if (q) out.q = q;
  const category = str(raw.category);
  if (category) out.category = category;
  const subCategory = str(raw.subCategory);
  if (subCategory) out.subCategory = subCategory;
  if (isOption(PDF_CONTENT_TYPES, raw.contentType)) out.contentType = raw.contentType;
  if (isOption(PDF_LANGUAGES, raw.language)) out.language = raw.language;
  const year = posInt(raw.year);
  if (year) out.year = year;
  if (isOption(PDF_SORTS, raw.sort) && raw.sort !== "latest") out.sort = raw.sort;
  const page = posInt(raw.page);
  if (page && page > 1) out.page = page;
  return out;
}

export function toPdfQueryParams(s: PdfSearch) {
  return { ...s, page: s.page ?? 1, limit: PDF_PAGE_SIZE };
}

/** Set (or, if already selected, clear) one filter; always back to page 1. */
export function withPdfFilter(s: PdfSearch, key: PdfFilterKey, value: string): PdfSearch {
  const { page: _page, ...rest } = s;
  const current = rest[key];
  if (current !== undefined && String(current) === value) {
    const { [key]: _removed, ...without } = rest;
    return without;
  }
  return { ...rest, [key]: key === "year" ? Number(value) : value };
}

export function hasActivePdfFilters(s: PdfSearch) {
  return (["category", "subCategory", "contentType", "language", "year"] as const).some(
    (k) => s[k] !== undefined,
  );
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatCount(n?: number | null): string {
  const v = n ?? 0;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(v);
}

/** Shape of an axios error from our API, for reading status / message safely. */
export type ApiError = { response?: { status?: number; data?: { message?: string } } };

export const contentTypeLabel = (v: string) =>
  PDF_CONTENT_TYPES.find((o) => o.value === v)?.label ?? v;
export const languageLabel = (v: string) => PDF_LANGUAGES.find((o) => o.value === v)?.label ?? v;
