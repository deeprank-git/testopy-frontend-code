// Screen sizes for the CMS preview (components/admin/cms/PreviewFrame.tsx).
// The preview renders the real site components in an iframe at the device's
// width, so the site's breakpoints (sm/md/lg/xl) see that width rather than
// the admin's window, then scales it down to fit.

export type DeviceId = "desktop" | "laptop" | "tablet" | "mobile";
export type Size = { width: number; height: number };

export const DEVICES: Record<DeviceId, Size & { label: string; rotatable: boolean }> = {
  desktop: { label: "Desktop", width: 1440, height: 900, rotatable: false },
  laptop: { label: "Laptop", width: 1280, height: 800, rotatable: false },
  tablet: { label: "Tablet", width: 820, height: 1180, rotatable: true },
  mobile: { label: "Mobile", width: 390, height: 844, rotatable: true },
};

/** The device's screen, turned sideways (`landscape`) if it can be. */
export function deviceSize(id: DeviceId, landscape: boolean): Size {
  const d = DEVICES[id];
  return landscape && d.rotatable
    ? { width: d.height, height: d.width }
    : { width: d.width, height: d.height };
}

/** How much to shrink `screen` to fit `space` (width, and height if given); at most 1. */
export function fitScale(screen: Size, space: { width: number; height?: number }): number {
  const byWidth = space.width / screen.width;
  const byHeight = space.height === undefined ? Infinity : space.height / screen.height;
  return Math.max(0.05, Math.min(1, byWidth, byHeight));
}
