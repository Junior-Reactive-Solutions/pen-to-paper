import { motion } from "motion/react";
import { Children, useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "./prefs";

interface SkeletonHandoffProps {
  loading: boolean;
  /** Skeleton blocks with the same geometry as the real content. */
  skeleton: ReactNode;
  children: ReactNode;
  /** Milliseconds before the "Warming the ink…" note appears. */
  warmAfter?: number;
}

/** A sepia skeleton that hands over to the real content, each block fading in 30 ms after the last. */
export function SkeletonHandoff({
  loading,
  skeleton,
  children,
  warmAfter = 3000,
}: SkeletonHandoffProps) {
  const reduced = useReducedMotion();
  const [warm, setWarm] = useState(false);

  useEffect(() => {
    if (!loading) {
      setWarm(false);
      return;
    }
    const t = setTimeout(() => setWarm(true), warmAfter);
    return () => clearTimeout(t);
  }, [loading, warmAfter]);

  if (loading) {
    return (
      <div aria-busy="true" data-shimmer={!reduced} className={reduced ? "" : "animate-pulse"}>
        {skeleton}
        {warm && (
          <p role="status" className="mt-3 text-small text-sepia-muted">
            Warming the ink…
          </p>
        )}
      </div>
    );
  }
  return (
    <div aria-busy="false">
      {Children.map(children, (child, i) => (
        <motion.div
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={reduced ? { duration: 0.01 } : { duration: 0.25, delay: i * 0.03 }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}

/** A block for building skeletons. Match the size of the real element. */
export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`rounded-control bg-sepia-line ${className}`} />;
}
