import { useEffect, useRef } from "react";

/**
 * Counts one view of the item `key` once the page shows it (`ready`), by
 * calling `send`. Public articles and PDFs are fetched without counting
 * (?countView=false), so this is the only count: one per visit, whether the
 * page was rendered on the server or in the browser. The ref keeps React's
 * development double-run of effects from counting twice.
 */
export function useCountView(
  key: string | undefined,
  ready: boolean,
  send: (key: string) => Promise<unknown>,
) {
  const counted = useRef<string | null>(null);
  useEffect(() => {
    if (!key || !ready || counted.current === key) return;
    counted.current = key;
    send(key).catch(() => {
      // A missed count isn't worth bothering the visitor about.
    });
  }, [key, ready, send]);
}
