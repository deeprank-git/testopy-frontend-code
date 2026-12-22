import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Command as Cmdk } from "cmdk";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, CornerDownLeft, Search, type LucideIcon } from "lucide-react";
import { GROUP, ITEM } from "@/components/site/CommandSearch";

export type AdminSearchItem = { to: string; label: string; icon: LucideIcon; hint?: string };

/**
 * ⌘K palette for the admin panel: same look as the student CommandSearch, but
 * it jumps between admin sections instead of searching student content.
 */
export function AdminCommandSearch({
  open,
  onOpenChange,
  items,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  items: AdminSearchItem[];
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 overflow-hidden rounded-2xl border border-border bg-popover shadow-float data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-[0.98] data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
        >
          <DialogPrimitive.Title className="sr-only">Search the admin panel</DialogPrimitive.Title>
          <Cmdk loop className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-border px-4">
              <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
              <Cmdk.Input
                autoFocus
                value={query}
                onValueChange={setQuery}
                placeholder="Go to an admin section…"
                className="h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
              />
              <kbd className="hidden h-6 items-center rounded-md border border-border bg-muted px-1.5 text-[11px] font-medium text-muted-foreground sm:inline-flex">
                Esc
              </kbd>
            </div>

            <Cmdk.List className="max-h-[60vh] overflow-y-auto overscroll-contain py-1">
              <Cmdk.Empty className="px-6 py-12 text-center">
                <p className="font-display font-semibold">No section matches “{query}”</p>
              </Cmdk.Empty>
              <Cmdk.Group heading="Jump to" className={GROUP}>
                {items.map(({ label, hint, icon: Icon, to }) => (
                  <Cmdk.Item
                    key={to}
                    value={label}
                    keywords={hint ? [hint] : undefined}
                    onSelect={() => {
                      onOpenChange(false);
                      navigate({ to: to as never });
                    }}
                    className={ITEM}
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-muted text-primary">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1">
                      <span className="block font-medium">{label}</span>
                      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Cmdk.Item>
                ))}
              </Cmdk.Group>
            </Cmdk.List>

            <div className="hidden items-center gap-4 border-t border-border bg-muted/40 px-4 py-2.5 text-[11px] text-muted-foreground sm:flex">
              <span className="inline-flex items-center gap-1.5">
                <kbd className="rounded border border-border bg-background px-1">↑</kbd>
                <kbd className="rounded border border-border bg-background px-1">↓</kbd> navigate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="rounded border border-border bg-background px-1">
                  <CornerDownLeft className="inline h-3 w-3" />
                </kbd>{" "}
                open
              </span>
              <span className="ml-auto">⌘K to open anywhere</span>
            </div>
          </Cmdk>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
