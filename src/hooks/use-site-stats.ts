import { useQuery } from "@tanstack/react-query";
import { getSiteStats } from "@/services/statsService";

/** Public site counts, shared by every page that shows them. */
export function useSiteStats() {
  return useQuery({ queryKey: ["site-stats"], queryFn: getSiteStats, staleTime: 5 * 60 * 1000 });
}
