import axiosClient from "@/api/axiosClient";
import type { PdfListResponse, PdfSearch } from "@/lib/study-material";
import { toPdfQueryParams } from "@/lib/study-material";

// ─── Public ────────────────────────────────────────────────────────────────

export async function listPdfs(search: PdfSearch): Promise<PdfListResponse> {
  const res = await axiosClient.get("/pdfs", { params: toPdfQueryParams(search) });
  return res.data; // { success, data, total, page, pages, facets }
}

// countView: false fetches without counting a view; the public PDF page counts
// it separately (countPdfView).
export async function getPdf(slug: string, { countView = true } = {}) {
  const res = await axiosClient.get(`/pdfs/${encodeURIComponent(slug)}`, {
    params: countView ? undefined : { countView: false },
  });
  return res.data; // { success, data, related }
}

/** Counts one view of a PDF. */
export async function countPdfView(slug: string) {
  await axiosClient.post(`/pdfs/${encodeURIComponent(slug)}/view`);
}

/** Direct link — the browser follows the attachment response and saves the file. */
export function pdfDownloadUrl(slug: string) {
  const base = ((import.meta.env.VITE_API_BASE_URL as string) ?? "").replace(/\/$/, "");
  return `${base}/pdfs/${encodeURIComponent(slug)}/download`;
}

// ─── Admin ─────────────────────────────────────────────────────────────────

export type PdfAdminInput = {
  title?: string;
  slug?: string;
  description?: string;
  category?: string;
  subCategory?: string;
  contentType?: string;
  language?: string;
  year?: number | "";
  tags?: string[];
  isFeatured?: boolean;
  isActive?: boolean;
  isArchived?: boolean;
  pdfFile?: File;
  pdfThumbnail?: File;
};

// Multipart (like currentAffairsService) so the PDF and thumbnail upload as
// real files; tags ride along JSON-stringified.
function buildForm(data: PdfAdminInput) {
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === "tags") form.append(key, JSON.stringify(value));
    else if (value instanceof File) form.append(key, value);
    else form.append(key, String(value));
  });
  return form;
}

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export type AdminPdfListParams = {
  q?: string;
  category?: string;
  language?: string;
  /** Archived items are only listed with "archived". */
  status?: "published" | "draft" | "archived";
  page?: number;
  limit?: number;
};

export async function adminListPdfs(params: AdminPdfListParams): Promise<PdfListResponse> {
  const res = await axiosClient.get("/admin/pdfs", { params });
  return res.data;
}

export async function adminListSubCategories(): Promise<{ data: string[] }> {
  const res = await axiosClient.get("/admin/pdfs/sub-categories");
  return res.data;
}

export async function createPdf(data: PdfAdminInput) {
  const res = await axiosClient.post("/admin/pdfs", buildForm(data), multipart);
  return res.data;
}

export async function updatePdf(id: string, data: PdfAdminInput) {
  const res = await axiosClient.patch(`/admin/pdfs/${id}`, buildForm(data), multipart);
  return res.data;
}

/** Hides it from students; restorePdf brings it back. */
export const archivePdf = (id: string) => updatePdf(id, { isArchived: true });

/** Comes back as a draft. */
export const restorePdf = (id: string) => updatePdf(id, { isArchived: false });

/** Permanently deletes it, with its files. */
export async function deletePdf(id: string) {
  const res = await axiosClient.delete(`/admin/pdfs/${id}`);
  return res.data;
}
