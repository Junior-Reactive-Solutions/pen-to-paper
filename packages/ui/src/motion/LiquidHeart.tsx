import { AnimatePresence, motion } from "motion/react";
import { useId } from "react";
import { cute } from "./springs";
import { useReducedMotion } from "./prefs";

const HEART =
  "M12 21C12 21 3 14.5 3 8.5 3 5.4 5.4 3 8.5 3c1.6 0 3 .8 3.5 2 .5-1.2 1.9-2 3.5-2C18.6 3 21 5.4 21 8.5 21 14.5 12 21 12 21z";
const WAVE = "M-24 0 q6 -2.2 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 V30 H-24 Z";

interface LiquidHeartProps {
  pressed: boolean;
  onPressedChange: (next: boolean) => void;
  /** Accessible name, for example "Love this poem". */
  label: string;
  count?: number;
}

/** A heart that fills with blush ink from the bottom, with a rolling counter. */
export function LiquidHeart({ pressed, onPressedChange, label, count }: LiquidHeartProps) {
  const reduced = useReducedMotion();
  const clip = useId();
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={() => onPressedChange(!pressed)}
      className="inline-flex items-center gap-1.5 rounded-control px-2 py-1.5 text-small font-medium text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        aria-hidden="true"
        className="overflow-visible"
      >
        <defs>
          <clipPath id={clip}>
            <path d={HEART} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <motion.g
            initial={false}
            animate={{ y: pressed ? 2 : 24 }}
            transition={reduced ? { duration: 0.01 } : cute}
          >
            <motion.path
              d={WAVE}
              fill="var(--blush)"
              animate={reduced ? { x: 0 } : { x: [0, 12] }}
              transition={
                reduced ? { duration: 0 } : { duration: 1.4, repeat: Infinity, ease: "linear" }
              }
            />
          </motion.g>
        </g>
        <path
          d={HEART}
          fill="none"
          stroke="var(--blush-deep)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <AnimatePresence>
          {pressed && !reduced && (
            <motion.circle
              key="drop"
              cx="12"
              cy="3"
              r="1.4"
              fill="var(--blush)"
              initial={{ opacity: 1, y: 0 }}
              animate={{ opacity: 0, y: -6 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
            />
          )}
        </AnimatePresence>
      </svg>
      {count !== undefined && (
        <span className="relative inline-block min-w-4 overflow-hidden text-left tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={count}
              className="inline-block"
              initial={reduced ? false : { y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { y: -10, opacity: 0 }}
              transition={{ duration: reduced ? 0.01 : 0.2 }}
            >
              {count}
            </motion.span>
          </AnimatePresence>
        </span>
      )}
    </button>
  );
}
