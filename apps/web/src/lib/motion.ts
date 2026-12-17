import type { Variants } from "motion/react";

/** Cards rise and fade in with a gentle spring. Under reduced motion the transform is dropped (MotionConfig). */
export const riseIn: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 260, damping: 26 } },
};
