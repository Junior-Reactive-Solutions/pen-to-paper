import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { useReducedMotion } from "./prefs";

/**
 * Swaps one icon for another with a short crossfade and a touch of blur, so the change reads as
 * one shape turning into another, not a flicker. Give each icon its own `iconKey`.
 * With reduced motion the swap is instant.
 */
export function CrossfadeIcon({ iconKey, children }: { iconKey: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <span className="relative grid place-items-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={iconKey}
          className="grid place-items-center"
          initial={reduced ? false : { opacity: 0, filter: "blur(4px)", scale: 0.85 }}
          animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0 } }
              : { opacity: 0, filter: "blur(4px)", scale: 0.85 }
          }
          transition={{ duration: reduced ? 0 : 0.18, ease: "easeOut" }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
