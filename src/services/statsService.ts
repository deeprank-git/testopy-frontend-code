import axiosClient from "@/api/axiosClient";

/** Real, public site counts from GET /api/stats. */
export type SiteStats = {
  students: number;
  exams: number;
  tests: number;
  testsTaken: number;
  currentAffairs: { total: number; topics: number; daysCovered: number; addedToday: number };
};

export async function getSiteStats() {
  const res = await axiosClient.get("/stats");
  return res.data.data as SiteStats;
}
