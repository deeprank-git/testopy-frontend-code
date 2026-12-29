import axiosClient from "@/api/axiosClient";

export async function getTests(params?: { category?: string; testSeries?: string; isActive?: boolean; isPublished?: boolean; paperType?: "mock" | "previous_year"; year?: number | string; search?: string }) {
  const res = await axiosClient.get("/tests", { params });
  return res.data;
}

export async function getTestById(id: string) {
  const res = await axiosClient.get(`/tests/${id}`);
  return res.data;
}

export async function createTest(data: Record<string, unknown>) {
  const res = await axiosClient.post("/admin/tests", data);
  return res.data;
}

export async function createTestWithQuestions(data: Record<string, unknown>) {
  const res = await axiosClient.post("/admin/tests/with-questions", data);
  return res.data;
}

export async function updateTest(id: string, data: Record<string, unknown>) {
  const res = await axiosClient.patch(`/admin/tests/${id}`, data);
  return res.data;
}

/** Admin-only: persist display sequence — `ids` in the order they should appear. */
export async function reorderTests(ids: string[]) {
  const res = await axiosClient.patch("/admin/tests/reorder", { ids });
  return res.data;
}

export async function restoreTest(id: string) {
  const res = await axiosClient.patch(`/admin/tests/${id}`, { isActive: true });
  return res.data;
}

/**
 * Really deletes it and everything inside. If it has been attempted, answers 409 with
 * `attempts`; passing that total as `deleteAttempts` deletes those results too.
 */
export async function permanentDeleteTest(id: string, deleteAttempts?: number) {
  const res = await axiosClient.delete(`/admin/tests/${id}/permanent`, {
    params: { deleteAttempts },
  });
  return res.data;
}

export async function deleteTest(id: string) {
  const res = await axiosClient.delete(`/admin/tests/${id}`);
  return res.data;
}
