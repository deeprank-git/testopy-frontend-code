import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";

// Route loaders fetch a page's data before it shows (lib/page-meta.ts), so a
// click can take a moment. A thin bar at the top shows that something is
// happening; it appears only if loading takes longer than SHOW_AFTER_MS, so
// fast navigations don't flicker.
const SHOW_AFTER_MS = 150;

export function NavigationProgress() {
  const loading = useRouterState({ select: (s) => s.isLoading });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!loading) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [loading]);

  if (!visible) return null;
  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      className="fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden bg-primary/20"
    >
      <div className="h-full w-1/3 bg-primary animate-[nav-progress_1s_ease-in-out_infinite]" />
    </div>
  );
}
