import axiosClient from "@/api/axiosClient";

export type ContactStatus = "new" | "read" | "resolved";

export type ContactMessage = {
  _id: string;
  name: string;
  email: string;
  phone: string;
  /** "" for messages sent without one (and for all messages before 2026-12). */
  subject?: string;
  message: string;
  status: ContactStatus;
  createdAt: string;
};

export async function submitContactMessage(data: {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
  website?: string;
}) {
  const res = await axiosClient.post("/contact", data);
  return res.data;
}

export async function adminGetContactMessages(params?: { status?: ContactStatus }) {
  const res = await axiosClient.get("/admin/contact-messages", { params });
  return res.data;
}

export async function adminUpdateContactMessage(id: string, status: ContactStatus) {
  const res = await axiosClient.patch(`/admin/contact-messages/${id}`, { status });
  return res.data;
}

export async function adminDeleteContactMessage(id: string) {
  const res = await axiosClient.delete(`/admin/contact-messages/${id}`);
  return res.data;
}
