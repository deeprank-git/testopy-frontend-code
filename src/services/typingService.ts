import axiosClient from "@/api/axiosClient";
import type {
  LeaderboardRow,
  PersonalBest,
  TypingAttempt,
  TypingListResponse,
  TypingTest,
} from "@/lib/typing/types";

// ─── Public ────────────────────────────────────────────────────────────────

export type TypingListParams = {
  language?: string;
  category?: string;
  q?: string;
  page?: number;
  limit?: number;
};

export async function listTypingTests(params: TypingListParams = {}): Promise<TypingListResponse> {
  const res = await axiosClient.get("/typing-tests", { params });
  return res.data;
}

export async function getTypingTest(slug: string): Promise<TypingTest> {
  const res = await axiosClient.get(`/typing-tests/${encodeURIComponent(slug)}`);
  return res.data.data;
}

export async function getTypingLeaderboard(slug: string): Promise<LeaderboardRow[]> {
  const res = await axiosClient.get(`/typing-tests/${encodeURIComponent(slug)}/leaderboard`);
  return res.data.data ?? [];
}

/** Called on the first keystroke; the server's start time is what counts. */
export async function startTypingAttempt(slug: string): Promise<{ attemptId: string }> {
  const res = await axiosClient.post(`/typing-tests/${encodeURIComponent(slug)}/start`);
  return res.data.data;
}

export async function submitTypingAttempt(id: string, typedText: string): Promise<TypingAttempt> {
  const res = await axiosClient.post(`/typing-attempts/${id}/submit`, { typedText });
  return res.data.data;
}

export async function getTypingAttempt(id: string): Promise<TypingAttempt> {
  const res = await axiosClient.get(`/typing-attempts/${id}`);
  return res.data.data;
}

export async function myTypingAttempts(): Promise<{
  data: TypingAttempt[];
  bests: PersonalBest[];
}> {
  const res = await axiosClient.get("/typing-attempts/me");
  return { data: res.data.data ?? [], bests: res.data.bests ?? [] };
}

// ─── Admin ─────────────────────────────────────────────────────────────────

export type TypingAdminInput = Partial<
  Pick<
    TypingTest,
    | "title"
    | "slug"
    | "description"
    | "instructions"
    | "examName"
    | "difficulty"
    | "language"
    | "keyboardLayout"
    | "passage"
    | "durationSeconds"
    | "targetWpm"
    | "passAccuracy"
    | "allowBackspace"
    | "isFeatured"
    | "isActive"
  >
> & { category?: string; typingThumbnail?: File };

function buildForm(data: TypingAdminInput) {
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (value instanceof File) form.append(key, value);
    else form.append(key, String(value));
  });
  return form;
}

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

export type AdminTypingListParams = {
  q?: string;
  language?: string;
  status?: "published" | "draft";
  page?: number;
  limit?: number;
};

export async function adminListTypingTests(
  params: AdminTypingListParams,
): Promise<TypingListResponse> {
  const res = await axiosClient.get("/admin/typing-tests", { params });
  return res.data;
}

export async function adminGetTypingTest(id: string): Promise<TypingTest> {
  const res = await axiosClient.get(`/admin/typing-tests/${id}`);
  return res.data.data;
}

export async function createTypingTest(data: TypingAdminInput) {
  const res = await axiosClient.post("/admin/typing-tests", buildForm(data), multipart);
  return res.data;
}

export async function updateTypingTest(id: string, data: TypingAdminInput) {
  const res = await axiosClient.patch(`/admin/typing-tests/${id}`, buildForm(data), multipart);
  return res.data;
}

export async function deleteTypingTest(id: string) {
  const res = await axiosClient.delete(`/admin/typing-tests/${id}`);
  return res.data;
}
