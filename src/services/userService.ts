import axiosClient from "@/api/axiosClient";

export async function getMe() {
  const res = await axiosClient.get("/users/me");
  return res.data;
}

// PUT /users/me is multipart/form-data (see Testopy-Backend-Workflow-and-Status.md
// §2) so a profile-picture file can ride along with the rest of the fields in
// one request.
export async function updateMe(data: {
  name?: string;
  email?: string;
  mobile?: string;
  username?: string;
  address?: string;
  country?: string;
  city?: string;
  password?: string;
  currentPassword?: string;
  profilePicture?: File;
  gender?: string;
  /** Illustrated avatar id; choosing one replaces an uploaded photo. */
  avatar?: string;
}) {
  const form = new FormData();
  // "" is sent (it clears that field); only undefined fields are left out.
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined) form.append(key, value);
  });
  const res = await axiosClient.put("/users/me", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
}

// DELETE /users/me — permanently deletes the logged-in student's account.
export async function deleteMe(password: string) {
  const res = await axiosClient.delete("/users/me", { data: { password } });
  return res.data;
}

export type NotificationPrefs = { examAlerts: boolean };

export async function updateNotificationPrefs(prefs: NotificationPrefs) {
  const res = await axiosClient.patch("/users/me/notification-preferences", prefs);
  return res.data;
}

export async function getAllUsers(params?: {
  role?: string;
  isActive?: boolean;
  /** Name, email or mobile, case-insensitive. */
  search?: string;
  /** 1..100. Omit to get every matching user (or 20 a page with `page`). */
  limit?: number;
  /** Paged results: the response adds total, page and pages. */
  page?: number;
}) {
  const res = await axiosClient.get("/admin/users", { params });
  return res.data;
}

export async function getUserById(id: string) {
  const res = await axiosClient.get(`/admin/users/${id}`);
  return res.data;
}

export async function updateUserByAdmin(
  id: string,
  data: Partial<{ role: string; isActive: boolean; name: string; email: string; mobile: string }>,
) {
  const res = await axiosClient.patch(`/admin/users/${id}`, data);
  return res.data;
}
