// The right-hand panel of the CMS editor: the section rendered with the form's
// values, at desktop or phone width. Links inside can't be followed.
import { useState, type ReactNode } from "react";
import { Monitor, Smartphone } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

type Device = "desktop" | "mobile";

export function PreviewFrame({ dirty, children }: { dirty: boolean; children: ReactNode }) {
  const [device, setDevice] = useState<Device>("desktop");
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          Preview
          {dirty && (
            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-normal text-amber-700 dark:text-amber-400">
              Not saved yet
            </span>
          )}
        </div>
        <ToggleGroup
          type="single"
          size="sm"
          value={device}
          onValueChange={(v) => v && setDevice(v as Device)}
          aria-label="Preview width"
        >
          <ToggleGroupItem value="desktop" aria-label="Desktop">
            <Monitor className="size-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="mobile" aria-label="Mobile">
            <Smartphone className="size-4" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="max-h-[75vh] overflow-auto bg-background p-3">
        <div
          className={cn(
            "pointer-events-none mx-auto select-none transition-[width]",
            device === "mobile" ? "w-[390px] max-w-full" : "w-full",
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
