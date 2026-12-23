import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { unwrapList } from "@/lib/api-unwrap";
import { summariseAttempts, type MyAttempt } from "@/lib/attempt-status";
import * as testAttemptService from "@/services/testAttemptService";

/**
 * The signed-in student's attempts summarised per test id (see
 * lib/attempt-status.ts); undefined while logged out. Same query key as the
 * Attempted Tests page, so the list is shared and refetched on each visit.
 */
export function useMyAttempts() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["attended"],
    queryFn: () => testAttemptService.getMyAttempts(),
    enabled: !!user,
  });
  return {
    attemptsByTest: user ? summariseAttempts(unwrapList<MyAttempt>(data)) : undefined,
    loading: !!user && isLoading,
  };
}
