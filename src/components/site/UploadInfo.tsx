import { useEffect, useRef, useState } from "react";
import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UPLOAD_SPECS, type UploadSpecKey } from "@/lib/upload-specs";

// How long the card stays after the mouse leaves, so it can move onto it.
const CLOSE_DELAY_MS = 150;

/**
 * ⓘ button next to an upload field. Hovering it (or tapping it on touch
 * screens, or Enter/Space from the keyboard) shows the recommended shape, size, format and
 * file size for that image (lib/upload-specs.ts).
 */
export function UploadInfo({ spec }: { spec: UploadSpecKey }) {
  const s = UPLOAD_SPECS[spec];
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Opened by hovering: the click that usually follows must not close it.
  const openedByHover = useRef(false);
  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  // Only a mouse hovers; touch opens it by tapping (onOpenChange below).
  const hoverOpen = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    cancelClose();
    if (!open) openedByHover.current = true;
    setOpen(true);
  };
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    cancelClose();
    closeTimer.current = setTimeout(() => change(false), CLOSE_DELAY_MS);
  };
  const change = (next: boolean) => {
    if (!next) openedByHover.current = false;
    setOpen(next);
  };
  useEffect(() => cancelClose, []);

  const rows: [string, string][] = [
    ["Shape", s.shape],
    ["Size", s.size],
    ["Format", s.format],
    ["File size", s.fileSize],
  ];
  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onPointerEnter={hoverOpen}
          onPointerLeave={hoverClose}
          onClick={(e) => {
            if (openedByHover.current) {
              openedByHover.current = false;
              e.preventDefault(); // keeps it open (Radix skips a prevented click)
            }
          }}
          aria-label={`${s.title}: recommended size and format`}
          className="inline-flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Info className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-80 text-sm"
        onPointerEnter={hoverOpen}
        onPointerLeave={hoverClose}
        // Opened by hover: keep focus on the page, not the card.
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <p className="mb-2 font-semibold">{s.title}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {s.tips.length > 0 && (
          <ul className="mt-3 list-disc space-y-1 border-t border-border pt-3 pl-4 text-[13px] text-muted-foreground">
            {s.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
