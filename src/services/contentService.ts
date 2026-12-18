// Admin CMS sections (backend: routes/contentRoutes.js, contentAdminRoutes.js).
import axiosClient from "@/api/axiosClient";

export type ContentDoc = {
  _id: string;
  key: string;
  data: Record<string, unknown>;
  updatedBy?: { _id: string; name?: string; email?: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type ContentRevision = {
  _id: string;
  key: string;
  data: Record<string, unknown>;
  savedBy?: { _id: string; name?: string; email?: string } | null;
  createdAt: string;
};

export async function getContent(keys: string[]) {
  const res = await axiosClient.get("/content", { params: { keys: keys.join(",") } });
  return res.data as { success: boolean; data: Record<string, Record<string, unknown>> };
}

export async function adminListContent() {
  return (await axiosClient.get("/admin/content")).data as { success: boolean; data: ContentDoc[] };
}

/**
 * expectedUpdatedAt: the section's updatedAt when the editor opened it, or null
 * if it was unsaved then. A mismatch returns 409 unless `force` is set.
 */
export async function saveContent(
  key: string,
  body: { data: unknown; expectedUpdatedAt?: string | null; force?: boolean },
) {
  return (await axiosClient.put(`/admin/content/${key}`, body)).data as {
    success: boolean;
    data: ContentDoc;
  };
}

export async function resetContent(key: string) {
  return (await axiosClient.delete(`/admin/content/${key}`)).data as { success: boolean };
}

export async function getRevisions(key: string) {
  return (await axiosClient.get(`/admin/content/${key}/revisions`)).data as {
    success: boolean;
    data: ContentRevision[];
  };
}
