import { motion, useAnimate } from "motion/react";
import { cute } from "./springs";
import { useReducedMotion } from "./prefs";

interface SquashToggleProps {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  /** Accessible name, for example "Lamplight (dark theme)". */
  label: string;
}

/** A switch whose knob stretches while it travels, then settles. */
export function SquashToggle({ checked, onCheckedChange, label }: SquashToggleProps) {
  const reduced = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLSpanElement>();

  function toggle() {
    if (!reduced && scope.current) {
      void animate(
        scope.current,
        { scaleX: [1.3, 1], scaleY: [0.82, 1] },
        { duration: 0.35, ease: "easeOut" },
      );
    }
    onCheckedChange(!checked);
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={toggle}
      className="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-sepia-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-ink"
        initial={false}
        animate={{ opacity: checked ? 1 : 0 }}
        transition={{ duration: reduced ? 0.01 : 0.2 }}
      />
      <motion.span
        ref={scope}
        aria-hidden="true"
        className="relative ml-1 block size-5 rounded-full bg-page shadow-card"
        initial={false}
        animate={{ x: checked ? 20 : 0 }}
        transition={reduced ? { duration: 0.01 } : cute}
      />
    </button>
  );
}
