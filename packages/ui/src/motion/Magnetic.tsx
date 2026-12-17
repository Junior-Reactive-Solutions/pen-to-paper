import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { snappy } from "./springs";
import { useCoarsePointer, useReducedMotion } from "./prefs";

/** How far the button should move toward the pointer. Pure, so it can be tested. */
export function magnetOffset(
  rect: { left: number; top: number; width: number; height: number },
  point: { x: number; y: number },
  radius: number,
  strength: number,
  maxShift = Infinity,
): { x: number; y: number } {
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = point.x - cx;
  const dy = point.y - cy;
  const reach = radius + Math.max(rect.width, rect.height) / 2;
  if (Math.hypot(dx, dy) > reach) return { x: 0, y: 0 };
  const clamp = (v: number) => Math.max(-maxShift, Math.min(maxShift, v));
  return { x: clamp(dx * strength), y: clamp(dy * strength) };
}

interface MagneticProps {
  radius?: number;
  strength?: number;
  /** The most the button ever moves, in pixels, however close the cursor is. */
  maxShift?: number;
  children: ReactNode;
}

/** Wraps one call-to-action. It leans toward the cursor; the label leans a little less for depth. */
export function Magnetic({ radius = 60, strength = 0.2, maxShift = 9, children }: MagneticProps) {
  const reduced = useReducedMotion();
  const coarse = useCoarsePointer();
  const enabled = !reduced && !coarse;
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(useMotionValue(0), snappy);
  const y = useSpring(useMotionValue(0), snappy);
  const lx = useSpring(useMotionValue(0), snappy);
  const ly = useSpring(useMotionValue(0), snappy);

  useEffect(() => {
    if (!enabled) return;
    function onMove(e: PointerEvent) {
      if (!ref.current) return;
      const o = magnetOffset(
        ref.current.getBoundingClientRect(),
        { x: e.clientX, y: e.clientY },
        radius,
        strength,
        maxShift,
      );
      x.set(o.x);
      y.set(o.y);
      lx.set(o.x * 0.5);
      ly.set(o.y * 0.5);
    }
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled, radius, strength, maxShift, x, y, lx, ly]);

  if (!enabled)
    return (
      <span data-magnetic="off" className="inline-block">
        {children}
      </span>
    );
  return (
    <motion.span ref={ref} data-magnetic="on" className="inline-block" style={{ x, y }}>
      <motion.span className="inline-block" style={{ x: lx, y: ly }}>
        {children}
      </motion.span>
    </motion.span>
  );
}
