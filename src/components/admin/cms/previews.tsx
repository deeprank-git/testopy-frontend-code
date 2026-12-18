// Section key -> how to preview it in the admin editor. Each entry renders the
// same View component the public site uses, with the resolved form content
// (resolveSection(def, fromForm(def, form))), so the preview is the real thing.
// Each page's stage adds its sections here.
import type { ReactNode } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each entry knows its own section type
export const PREVIEWS: Record<string, (content: any) => ReactNode> = {};
