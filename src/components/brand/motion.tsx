import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, type HTMLMotionProps } from "framer-motion";

// Motion standards for the public site. One easing curve, short distances,
// and everything collapses to a plain render when the visitor prefers
// reduced motion. Sections reveal once — nothing re-animates on scroll back.

export const EASE = [0.2, 0.8, 0.2, 1] as const;

type RevealProps = Omit<HTMLMotionProps<"div">, "initial" | "whileInView"> & {
  children: ReactNode;
  delay?: number;
  /** Vertical travel in px. */
  y?: number;
};

/** Fades + rises its children into view the first time they scroll in. */
export function Reveal({ children, delay = 0, y = 18, ...rest }: RevealProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div {...(rest as object)}>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease: EASE, delay }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Counts from 0 to `value` once visible. Renders the final value on the server
    and with reduced motion, so the number is never wrong or missing. */
export function CountUp({
  value,
  format = (n) => Math.round(n).toLocaleString("en-IN"),
  duration = 1.4,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [shown, setShown] = useState<number | null>(null);

  useEffect(() => {
    if (!inView || reduce || !Number.isFinite(value)) return;
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, value, duration]);

  return (
    <span ref={ref} className={className}>
      {format(shown ?? value)}
    </span>
  );
}
