import { useMotionValue, useSpring, useTransform } from "motion/react";
import { useRef } from "react";
import { gentle } from "./springs";
import { useReducedMotion } from "./prefs";

/** Tilt in degrees for a pointer velocity in pixels per second, capped at +-max. */
export function tiltFromVelocity(velocity: number, k = 0.02, max = 12): number {
  return Math.max(-max, Math.min(max, velocity * k));
}

interface PointerLike {
  clientX: number;
  clientY: number;
  timeStamp: number;
}

/** Tilts a dragged card with the speed of the pointer, then settles flat. Off under reduced motion. */
export function useVelocityTilt({ max = 12, k = 0.02 }: { max?: number; k?: number } = {}) {
  const reduced = useReducedMotion();
  const rawZ = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateZ = useSpring(rawZ, gentle);
  const rotateY = useSpring(rawY, gentle);
  const filter = useTransform(
    rotateZ,
    (z) => `drop-shadow(${(-z * 0.8).toFixed(2)}px 6px 8px rgb(var(--shadow-tint) / 0.22))`,
  );
  const last = useRef<PointerLike | null>(null);

  function onPointerMove(e: PointerLike) {
    if (reduced) return;
    const prev = last.current;
    last.current = { clientX: e.clientX, clientY: e.clientY, timeStamp: e.timeStamp };
    if (!prev) return;
    const dt = Math.max(1, e.timeStamp - prev.timeStamp);
    const vx = ((e.clientX - prev.clientX) / dt) * 1000;
    const vy = ((e.clientY - prev.clientY) / dt) * 1000;
    rawZ.set(tiltFromVelocity(vx, k, max));
    rawY.set(tiltFromVelocity(-vy, k, max));
  }

  function settle() {
    last.current = null;
    rawZ.set(0);
    rawY.set(0);
  }

  return {
    disabled: reduced,
    style: { rotateZ, rotateY, filter },
    raw: { rotateZ: rawZ, rotateY: rawY },
    handlers: {
      onPointerMove,
      onPointerUp: settle,
      onPointerLeave: settle,
      onPointerCancel: settle,
    },
  };
}
