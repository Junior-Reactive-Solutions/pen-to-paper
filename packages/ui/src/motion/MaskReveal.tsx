import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useReducedMotion } from "./prefs";

/**
 * Uncovers its content with a moving mask (a clip) instead of fading it, so edges stay crisp.
 * `from` is the edge the reveal starts from. With reduced motion it is simply shown.
 */
export function MaskReveal({
  children,
  from = "top",
  delay = 0,
  className,
}: {
  children: ReactNode;
  from?: "top" | "bottom" | "left";
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const hidden = {
    top: "inset(0 0 100% 0)",
    bottom: "inset(100% 0 0 0)",
    left: "inset(0 100% 0 0)",
  }[from];
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { clipPath: hidden }}
      animate={{ clipPath: "inset(0 0 0 0)" }}
      transition={{ duration: reduced ? 0 : 0.32, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}
