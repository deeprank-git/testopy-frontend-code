import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Eyebrow + editorial headline + supporting copy, with an optional action on the right. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  tone = "light",
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  align?: "left" | "center";
  tone?: "light" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "flex flex-col gap-5 md:flex-row md:items-end md:justify-between",
        align === "center" && "md:flex-col md:items-center text-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && (
          <div
            className={cn(
              "eyebrow mb-3 inline-flex items-center gap-2",
              dark ? "text-brand-lime" : "text-primary",
            )}
          >
            <span
              className={cn("h-1.5 w-1.5 rounded-full", dark ? "bg-brand-lime" : "bg-primary")}
            />
            {eyebrow}
          </div>
        )}
        <h2 className={cn("type-display-md text-balance", dark ? "text-white" : "text-foreground")}>
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "mt-3 text-base md:text-lg text-pretty",
              dark ? "text-white/60" : "text-muted-foreground",
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
