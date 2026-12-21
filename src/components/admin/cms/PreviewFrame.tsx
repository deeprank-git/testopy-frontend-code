// The right-hand panel of the CMS editor: the section rendered with the form's
// values on a chosen device. It renders in an iframe at the device's real
// width (FramePortal), so the site's breakpoints show that device's layout,
// scaled down to fit. "Full screen" shows the device's whole screen, at Fit or
// 100% zoom. Links inside can't be followed.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Laptop,
  Maximize2,
  Monitor,
  RotateCw,
  Smartphone,
  Tablet,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DEVICES, deviceSize, fitScale, type DeviceId, type Size } from "@/lib/cms/preview-devices";
import { cn } from "@/lib/utils";
import { FramePortal } from "./FramePortal";

const ICONS: Record<DeviceId, LucideIcon> = {
  desktop: Monitor,
  laptop: Laptop,
  tablet: Tablet,
  mobile: Smartphone,
};
const STORAGE_KEY = "cms-preview-device";

type View = { device: DeviceId; landscape: boolean };

function useView() {
  const [view, setView] = useState<View>({ device: "desktop", landscape: false });
  // Remember the last device across sections and visits.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as View | null;
      if (saved && saved.device in DEVICES)
        setView({ device: saved.device, landscape: !!saved.landscape });
    } catch {
      // Ignore a broken saved value.
    }
  }, []);
  const update = (v: View) => {
    setView(v);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(v));
    } catch {
      // Private mode etc.
    }
  };
  return [view, update] as const;
}

/** Width (and height) of an element, kept up to date. */
function useSpace<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [space, setSpace] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSpace({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, space] as const;
}

function DeviceControls({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const size = deviceSize(view.device, view.landscape);
  return (
    <div className="flex items-center gap-1">
      <ToggleGroup
        type="single"
        size="sm"
        value={view.device}
        onValueChange={(v) => v && onChange({ ...view, device: v as DeviceId })}
        aria-label="Preview device"
      >
        {(Object.keys(DEVICES) as DeviceId[]).map((id) => {
          const Icon = ICONS[id];
          return (
            <ToggleGroupItem
              key={id}
              value={id}
              aria-label={DEVICES[id].label}
              title={DEVICES[id].label}
            >
              <Icon className="size-4" />
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8"
        disabled={!DEVICES[view.device].rotatable}
        aria-label="Rotate"
        title="Rotate"
        onClick={() => onChange({ ...view, landscape: !view.landscape })}
      >
        <RotateCw className="size-4" />
      </Button>
      <span className="hidden w-[4.75rem] text-right text-xs tabular-nums text-muted-foreground sm:inline">
        {size.width} × {size.height}
      </span>
    </div>
  );
}

/** The device's screen at `scale`; `height` is the frame's own height. */
function ScaledFrame({
  size,
  height,
  scale,
  onContentHeight,
  children,
}: {
  size: Size;
  height: number;
  scale: number;
  onContentHeight?: (h: number) => void;
  children: ReactNode;
}) {
  return (
    <div
      className="relative mx-auto overflow-hidden rounded-md bg-background shadow-sm ring-1 ring-border"
      style={{ width: size.width * scale, height: height * scale }}
    >
      <FramePortal
        title="Preview"
        width={size.width}
        height={height}
        onContentHeight={onContentHeight}
        style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        {children}
      </FramePortal>
    </div>
  );
}

export function PreviewFrame({ dirty, children }: { dirty: boolean; children: ReactNode }) {
  const [view, setView] = useView();
  const [full, setFull] = useState(false);
  const size = deviceSize(view.device, view.landscape);
  const [panelRef, panel] = useSpace<HTMLDivElement>();
  // The panel shows the whole section: the frame grows to its content.
  const [contentHeight, setContentHeight] = useState(200);
  // Re-measure from small on a new screen size: full-screen-tall sections
  // (min-h-screen) would otherwise keep the last device's height.
  useEffect(() => setContentHeight(200), [size.width, size.height]);
  const scale = fitScale(size, { width: Math.max(panel.width - 24, 1) });

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="flex items-center gap-2 text-sm font-medium">
          Preview
          {dirty && (
            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-normal text-amber-700 dark:text-amber-400">
              Not saved yet
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <DeviceControls view={view} onChange={setView} />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label="Full screen preview"
            title="Full screen"
            onClick={() => setFull(true)}
          >
            <Maximize2 className="size-4" />
          </Button>
        </div>
      </div>
      {/* The scrollbar's space is always kept (scrollbar-gutter), so the width the
          preview scales to doesn't change when a scrollbar appears. Otherwise a
          preview whose height sits right at the limit loops: scrollbar on ->
          narrower -> shorter -> scrollbar off -> wider -> taller -> on... */}
      <div
        ref={panelRef}
        className="max-h-[75vh] overflow-auto bg-muted/30 p-3 [scrollbar-gutter:stable]"
      >
        {full ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Showing full screen…</p>
        ) : panel.width > 0 ? (
          <ScaledFrame
            key={`${size.width}x${size.height}`}
            size={size}
            height={Math.max(contentHeight, 1)}
            scale={scale}
            onContentHeight={setContentHeight}
          >
            {children}
          </ScaledFrame>
        ) : null}
        {!full && scale < 1 && (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {DEVICES[view.device].label} width, shown at {Math.round(scale * 100)}%
          </p>
        )}
      </div>

      <FullScreenPreview
        open={full}
        onOpenChange={setFull}
        view={view}
        onViewChange={setView}
        dirty={dirty}
      >
        {children}
      </FullScreenPreview>
    </div>
  );
}

function FullScreenPreview({
  open,
  onOpenChange,
  view,
  onViewChange,
  dirty,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  view: View;
  onViewChange: (v: View) => void;
  dirty: boolean;
  children: ReactNode;
}) {
  const [zoom, setZoom] = useState<"fit" | "100">("fit");
  const size = deviceSize(view.device, view.landscape);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col bg-background focus:outline-none"
          aria-describedby={undefined}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
            <DialogPrimitive.Title className="flex items-center gap-2 text-sm font-medium">
              Full screen preview
              {dirty && (
                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-normal text-amber-700 dark:text-amber-400">
                  Not saved yet
                </span>
              )}
            </DialogPrimitive.Title>
            <div className="flex items-center gap-2">
              <DeviceControls view={view} onChange={onViewChange} />
              <ToggleGroup
                type="single"
                size="sm"
                value={zoom}
                onValueChange={(v) => v && setZoom(v as "fit" | "100")}
                aria-label="Zoom"
              >
                <ToggleGroupItem value="fit" className="px-2.5 text-xs">
                  Fit
                </ToggleGroupItem>
                <ToggleGroupItem value="100" className="px-2.5 text-xs">
                  100%
                </ToggleGroupItem>
              </ToggleGroup>
              <DialogPrimitive.Close asChild>
                <Button type="button" variant="outline" size="sm">
                  <X className="size-4" /> Close
                </Button>
              </DialogPrimitive.Close>
            </div>
          </div>
          {open && (
            <FullScreenStage size={size} zoom={zoom}>
              {children}
            </FullScreenStage>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** The device's whole screen (its own scroll inside), fitted to the window or at 100%. */
function FullScreenStage({
  size,
  zoom,
  children,
}: {
  size: Size;
  zoom: "fit" | "100";
  children: ReactNode;
}) {
  const [ref, space] = useSpace<HTMLDivElement>();
  // The stage's padding (p-6 on both sides), and the size caption under the frame.
  const PAD = 48;
  const CAPTION = 28;
  const scale =
    zoom === "fit"
      ? fitScale(size, { width: space.width - PAD, height: space.height - PAD - CAPTION })
      : 1;
  return (
    <div
      ref={ref}
      className={cn(
        "min-h-0 flex-1 overflow-auto bg-muted/40 p-6 [scrollbar-gutter:stable]",
        zoom === "fit" && "grid place-items-center",
      )}
    >
      {space.width > 0 && (
        <div>
          <ScaledFrame
            key={`${size.width}x${size.height}`}
            size={size}
            height={size.height}
            scale={scale}
          >
            {children}
          </ScaledFrame>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {size.width} × {size.height}
            {scale < 1 && ` · ${Math.round(scale * 100)}%`}
          </p>
        </div>
      )}
    </div>
  );
}
