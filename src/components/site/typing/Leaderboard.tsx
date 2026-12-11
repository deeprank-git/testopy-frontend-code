import { useQuery } from "@tanstack/react-query";
import { Medal, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getTypingLeaderboard } from "@/services/typingService";
import { resolveMediaUrl } from "@/services/mediaService";
import { cn } from "@/lib/utils";

const MEDAL = ["text-amber-500", "text-slate-400", "text-orange-700"];

export function Leaderboard({
  slug,
  limit = 10,
  className,
}: {
  slug: string;
  limit?: number;
  className?: string;
}) {
  const {
    data = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["typing-leaderboard", slug],
    queryFn: () => getTypingLeaderboard(slug),
  });

  return (
    <Card id="leaderboard" className={cn("scroll-mt-24 p-4", className)}>
      <h2 className="flex items-center gap-2 font-semibold">
        <Trophy className="h-4 w-4 text-amber-500" /> Leaderboard
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Best net speed per student, with passing accuracy.
      </p>

      <div className="mt-3">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        ) : isError ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Couldn't load the leaderboard.
          </p>
        ) : data.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No one yet — log in and be the first on the leaderboard.
          </p>
        ) : (
          <ol className="divide-y">
            {data.slice(0, limit).map((row) => (
              <li key={row.userId} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-6 text-center font-semibold tabular-nums">
                  {row.rank <= 3 ? (
                    <Medal className={cn("mx-auto h-4 w-4", MEDAL[row.rank - 1])} />
                  ) : (
                    row.rank
                  )}
                </span>
                {row.profilePicture ? (
                  <img
                    src={resolveMediaUrl(row.profilePicture)}
                    alt=""
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {row.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate">{row.name}</span>
                <span className="text-right tabular-nums">
                  <span className="font-semibold">{row.netWpm}</span>
                  <span className="text-xs text-muted-foreground"> WPM</span>
                  <span className="block text-[11px] text-muted-foreground">{row.accuracy}%</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  );
}
