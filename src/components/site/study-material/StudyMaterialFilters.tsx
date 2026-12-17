import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Globe,
  Layers,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import {
  contentTypeLabel,
  hasActivePdfFilters,
  languageLabel,
  type FacetOption,
  type PdfFacets,
  type PdfFilterKey,
  type PdfSearch,
} from "@/lib/study-material";

const VISIBLE_OPTIONS = 6;

const GROUPS: {
  key: PdfFilterKey;
  title: string;
  icon: LucideIcon;
  label?: (v: string) => string;
}[] = [
  { key: "category", title: "Category", icon: Tag },
  { key: "subCategory", title: "Sub-category", icon: BookOpen },
  { key: "contentType", title: "Content type", icon: Layers, label: contentTypeLabel },
  { key: "language", title: "Language", icon: Globe, label: languageLabel },
  { key: "year", title: "Year", icon: CalendarDays },
];

function FilterGroup({
  title,
  icon: Icon,
  options,
  selected,
  label,
  onSelect,
}: {
  title: string;
  icon: LucideIcon;
  options: FacetOption[];
  selected?: string;
  label?: (v: string) => string;
  onSelect: (value: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? options : options.slice(0, VISIBLE_OPTIONS);
  const hidden = options.length - VISIBLE_OPTIONS;

  return (
    <Collapsible defaultOpen className="border-t border-border py-3 first:border-t-0">
      <CollapsibleTrigger className="group flex w-full items-center justify-between text-sm font-semibold">
        <span className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          {title}
        </span>
        <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=closed]:-rotate-90" />
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 space-y-0.5">
        {visible.map((o) => {
          const isSelected = selected === o.value;
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => onSelect(o.value)}
              aria-pressed={isSelected}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                isSelected && "bg-primary/10 font-medium text-primary",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={cn(
                    "grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full border",
                    isSelected ? "border-primary" : "border-muted-foreground/40",
                  )}
                >
                  {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                </span>
                <span className="truncate">{label ? label(o.label) : o.label}</span>
              </span>
              <span className="shrink-0 rounded-full bg-muted px-1.5 text-[11px] text-muted-foreground">
                {o.count}
              </span>
            </button>
          );
        })}
        {hidden > 0 && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="px-2 pt-1 text-xs font-medium text-primary hover:underline"
          >
            {showAll ? "Show less" : `Show ${hidden} more`}
          </button>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

export function StudyMaterialFilters({
  facets,
  search,
  total,
  onSelect,
  onClear,
}: {
  facets?: PdfFacets;
  search: PdfSearch;
  total?: number;
  onSelect: (key: PdfFilterKey, value: string) => void;
  onClear: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold">Filters</div>
            {total !== undefined && (
              <div className="text-xs text-muted-foreground">{total} study materials available</div>
            )}
          </div>
        </div>
        {hasActivePdfFilters(search) && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs font-medium text-primary hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      {GROUPS.map((g) => {
        const options = facets?.[g.key] ?? [];
        if (options.length === 0) return null;
        const selected = search[g.key] !== undefined ? String(search[g.key]) : undefined;
        return (
          <FilterGroup
            key={g.key}
            title={g.title}
            icon={g.icon}
            options={options}
            selected={selected}
            label={g.label}
            onSelect={(v) => onSelect(g.key, v)}
          />
        );
      })}
    </div>
  );
}
