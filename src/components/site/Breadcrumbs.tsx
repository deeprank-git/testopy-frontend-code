import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
      {items.map((it, i) => {
        const isLast = i === items.length - 1;
        // Phones: long names shorten to one line, short ones stay whole.
        const long = it.label.length > 20;
        return (
          <span
            key={i}
            className={`flex min-w-0 items-center gap-1.5 ${long ? "max-sm:shrink-[9999]" : ""}`}
          >
            {it.to && !isLast ? (
              <Link to={it.to} className="hover:text-primary max-sm:truncate">
                {it.label}
              </Link>
            ) : (
              <span className={`max-sm:truncate ${isLast ? "text-foreground font-medium" : ""}`}>
                {it.label}
              </span>
            )}
            {!isLast && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
          </span>
        );
      })}
    </nav>
  );
}
