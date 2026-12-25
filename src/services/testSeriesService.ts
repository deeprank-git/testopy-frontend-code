import axiosClient from "@/api/axiosClient";
import type { ImportantDates } from "@/lib/important-dates";
import type { ExamDetails } from "@/lib/exam-details";

export async function getTestSeries(params?: {
  category?: string;
  isActive?: boolean;
  isPublished?: boolean;
  /** "summary": list fields only (much smaller; ignored by older API versions). */
  fields?: "summary";
}) {
  const res = await axiosClient.get("/test-series", { params });
  return res.data;
}

export async function getTestSeriesById(id: string) {
  const res = await axiosClient.get(`/test-series/${id}`);
  return res.data;
}

// Entries are exact { from, to }, { text }, or both — see lib/important-dates.ts.
export type { ImportantDates };

export type TestSeriesInput = {
  name: string;
  description: string;
  category: string;
  isPaid: boolean;
  price: number;
  isPopular?: boolean;
  marksPerQuestion: number;
  negativeMarking: boolean;
  negativeMarksPerQuestion: number;
  officialWebsite: string;
  applyLink: string;
  importantDates: ImportantDates;
  examDetails?: ExamDetails;
  order?: number;
  imageFile?: File | null;
  /** Clears the series' own logo, so it shows its category's (ignored with imageFile). */
  removeImage?: boolean;
  notificationPdfFile?: File | null;
};

// Admin create/update are multipart (routes/testSeriesAdminRoutes.js reads
// `image` and `notificationPdf` files); importantDates and examDetails travel as JSON strings.
const JSON_FIELDS = new Set(["importantDates", "examDetails"]);

function toSeriesFormData(input: Partial<TestSeriesInput> & { isPublished?: boolean }) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(input)) {
    if (
      value === undefined ||
      value === null ||
      key === "imageFile" ||
      key === "notificationPdfFile"
    )
      continue;
    fd.append(key, JSON_FIELDS.has(key) ? JSON.stringify(value) : String(value));
  }
  if (input.imageFile) fd.append("image", input.imageFile);
  if (input.notificationPdfFile) fd.append("notificationPdf", input.notificationPdfFile);
  return fd;
}

export async function createTestSeries(input: TestSeriesInput) {
  const res = await axiosClient.post("/admin/test-series", toSeriesFormData(input));
  return res.data;
}

export async function updateTestSeries(
  id: string,
  input: Partial<TestSeriesInput> & { isPublished?: boolean },
) {
  const res = await axiosClient.patch(`/admin/test-series/${id}`, toSeriesFormData(input));
  return res.data;
}

/** Admin-only: persist display sequence — `ids` in the order they should appear. */
export async function reorderTestSeries(ids: string[]) {
  const res = await axiosClient.patch("/admin/test-series/reorder", { ids });
  return res.data;
}

export async function restoreTestSeries(id: string) {
  const res = await axiosClient.patch(`/admin/test-series/${id}`, { isActive: true });
  return res.data;
}

/** Really deletes it and everything inside; 409 if students have attempted any of it. */
export async function permanentDeleteTestSeries(id: string) {
  const res = await axiosClient.delete(`/admin/test-series/${id}/permanent`);
  return res.data;
}

export async function deleteTestSeries(id: string) {
  const res = await axiosClient.delete(`/admin/test-series/${id}`);
  return res.data;
}
