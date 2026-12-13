import { cn } from "@/lib/utils";

/** Loading placeholder: a soft surface with a slow light sweep (static when motion is reduced). */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("skeleton-shimmer rounded-lg", className)} {...props} />;
}

export { Skeleton };
