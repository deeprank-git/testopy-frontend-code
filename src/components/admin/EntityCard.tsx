import { Link } from "@tanstack/react-router";
import { MoreHorizontal, Plus, Star } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type CardAction = {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
};

/**
 * Card for categories and test series in the Exams drill-down, in the same
 * style as the student-facing exam cards (FeaturedExamCard on /exams): logo
 * tile, bold title, pill chips. `media` is the logo students see —
 * CategoryGlyph for a category, ExamLogo for a test series.
 */
export function EntityCard({
  href,
  title,
  media,
  subtitle,
  badges,
  actions,
  muted,
  dragHandle,
}: {
  href: string;
  title: string;
  media: ReactNode;
  subtitle?: ReactNode;
  badges?: ReactNode;
  actions?: CardAction[];
  muted?: boolean;
  /** Optional handle (e.g. a sortable grip), shown beside the actions menu. */
  dragHandle?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "group relative h-full rounded-2xl border border-border bg-card lift hover:border-primary/40",
        muted && "opacity-70",
      )}
    >
      <Link
        to={href as never}
        className="flex h-full flex-col rounded-2xl p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {media}
        <h3 className="mt-4 line-clamp-2 font-display font-bold leading-snug transition group-hover:text-primary">
          {title}
        </h3>
        {(subtitle || badges) && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {subtitle && <CardChip>{subtitle}</CardChip>}
            {badges}
          </div>
        )}
      </Link>
      {(dragHandle || (actions && actions.length > 0)) && (
        <div className="absolute right-3 top-3 flex items-center gap-1">
          {dragHandle}
          {actions && actions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                  aria-label={`Actions for ${title}`}
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {actions.map((a) => (
                  <DropdownMenuItem
                    key={a.label}
                    onSelect={a.onSelect}
                    disabled={a.disabled}
                    className={a.destructive ? "text-destructive focus:text-destructive" : undefined}
                  >
                    {a.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}
    </div>
  );
}

/** Small neutral pill, the same shape as the chips on the student exam cards. */
export function CardChip({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** The amber "Popular" chip students see on popular exams. */
export function PopularChip() {
  return (
    <CardChip className="bg-brand-amber/15 text-[#b86e00]">
      <Star className="h-3 w-3 fill-current" /> Popular
    </CardChip>
  );
}

export function NewEntityCard({ label, onClick }: { label: string; onClick: () => void }) {
  // Same dashed tint as the "Explore all exams" tile on the student home page.
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/30 bg-primary-soft/70 font-semibold text-primary transition duration-200 hover:border-primary/60 hover:bg-primary-soft"
    >
      <Plus className="size-6" />
      <span className="text-sm">{label}</span>
    </button>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-card p-5">
          <div className="size-14 animate-pulse rounded-2xl bg-muted" />
          <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-muted" />
          <div className="mt-3 h-4 w-1/3 animate-pulse rounded-full bg-muted" />
        </div>
      ))}
    </div>
  );
}
