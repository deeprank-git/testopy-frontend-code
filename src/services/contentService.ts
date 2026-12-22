// Admin CMS sections (backend: routes/contentRoutes.js, contentAdminRoutes.js).
import axiosClient from "@/api/axiosClient";
import type { ApiEmailSection } from "@/lib/cms/email-sections";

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

/** Every email's text slots, defaults and placeholders (CMS → Emails). */
export async function adminGetEmailSections() {
  return (await axiosClient.get("/admin/content/emails")).data as {
    success: boolean;
    data: Record<string, ApiEmailSection>;
  };
}

/** The email as it would be sent with this (unsaved) text and sample values. */
export async function previewEmail(key: string, data: Record<string, unknown>) {
  return (await axiosClient.post(`/admin/content/emails/${key}/preview`, { data })).data as {
    success: boolean;
    data: { subject: string; html: string; unknownPlaceholders: string[] };
  };
}
