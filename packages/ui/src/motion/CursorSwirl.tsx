import { useEffect, useRef } from "react";
import { useCoarsePointer, useReducedMotion } from "./prefs";

export interface Mote {
  /** Where the cursor was when this mote was released. */
  x: number;
  y: number;
  /** Seconds lived so far. */
  age: number;
  life: number;
  /** Starting angle and turning speed of its little spiral, in radians. */
  phase: number;
  spin: number;
  /** How wide the spiral opens, in pixels. */
  reach: number;
  size: number;
  /** 0 is the main sepia, 1 is the rare blush fleck. */
  tone: 0 | 1;
}

/** Where a mote is drawn, how big and how visible. Pure, so the look is testable. */
export function moteLook(m: Mote) {
  const t = Math.min(1, m.age / m.life);
  const ease = 1 - (1 - t) * (1 - t); // opens quickly, then drifts
  const angle = m.phase + m.spin * t;
  const radius = m.reach * ease;
  return {
    x: m.x + Math.cos(angle) * radius,
    y: m.y + Math.sin(angle) * radius,
    size: m.size * (1 - t * 0.85),
    alpha: 0.5 * (1 - t) * (1 - t),
    done: t >= 1,
  };
}

/** How many motes a stretch of cursor travel releases: one per 16px, never a burst. */
export function motesForDistance(
  distance: number,
  carry: number,
): { count: number; carry: number } {
  const total = carry + distance;
  const count = Math.min(2, Math.floor(total / 16));
  return { count, carry: count === 2 ? 0 : total - count * 16 };
}

/**
 * The touch screen version of the swirl: there is no cursor to follow, so a light tap releases a
 * small ring of motes that spiral out from under the finger and fade, like ink blooming in water.
 */
export function bloomMotes(x: number, y: number, rand: () => number = Math.random): Mote[] {
  const count = 9;
  return Array.from({ length: count }, (_, i) => ({
    x,
    y,
    age: 0,
    life: 0.6 + rand() * 0.25,
    phase: (i / count) * Math.PI * 2 + rand() * 0.4,
    spin: 1.6 + rand() * 0.8, // all one way, so the ring turns together
    reach: 16 + rand() * 8,
    size: 1.6 + rand() * 1.2,
    tone: i === 0 && rand() < 0.3 ? 1 : 0,
  }));
}

/** A tap is short and still. A scroll or a swipe never blooms. */
export function isTap(
  down: { x: number; y: number; t: number },
  up: { x: number; y: number; t: number },
) {
  return Math.hypot(up.x - down.x, up.y - down.y) < 10 && up.t - down.t < 350;
}

const MAX_MOTES = 36;
const EDITING = "input, textarea, select, [contenteditable='true'], [contenteditable='']";

/**
 * A faint, short-lived swirl of sepia motes that follows the cursor. Quiet by design: tiny, slow to
 * appear, gone in under a second, at most a few dozen on screen, and silent while writing or
 * typing and when the reader prefers reduced motion. On touch screens it becomes a small bloom
 * under each light tap instead (see bloomMotes).
 */
export function CursorSwirl() {
  const reduced = useReducedMotion();
  const coarse = useCoarsePointer();
  const canvas = useRef<HTMLCanvasElement>(null);
  const enabled = !reduced;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext?.("2d");
    if (!enabled || !el || !ctx) return;

    const motes: Mote[] = [];
    let last: { x: number; y: number } | null = null;
    let carry = 0;
    let frame = 0;
    let prev = 0;
    let colors = readColors();

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.floor(window.innerWidth * dpr);
      el.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();

    let down: { x: number; y: number; t: number } | null = null;
    function onDown(e: PointerEvent) {
      if (e.pointerType === "mouse") return;
      down =
        e.target instanceof Element && e.target.closest(EDITING)
          ? null
          : { x: e.clientX, y: e.clientY, t: e.timeStamp };
    }
    function onUp(e: PointerEvent) {
      if (e.pointerType === "mouse" || !down) return;
      if (isTap(down, { x: e.clientX, y: e.clientY, t: e.timeStamp })) {
        for (const m of bloomMotes(e.clientX, e.clientY))
          if (motes.length < MAX_MOTES) motes.push(m);
        if (!frame) frame = requestAnimationFrame(tick);
      }
      down = null;
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType === "touch" || coarse) return;
      if (e.target instanceof Element && e.target.closest(EDITING)) {
        last = null; // she is writing: stay out of the way
        return;
      }
      if (last) {
        const release = motesForDistance(Math.hypot(e.clientX - last.x, e.clientY - last.y), carry);
        carry = release.carry;
        for (let i = 0; i < release.count && motes.length < MAX_MOTES; i++) {
          motes.push({
            x: e.clientX,
            y: e.clientY,
            age: 0,
            life: 0.65 + Math.random() * 0.3,
            phase: Math.random() * Math.PI * 2,
            spin: (Math.random() < 0.5 ? -1 : 1) * (2.4 + Math.random() * 1.6),
            reach: 7 + Math.random() * 7,
            size: 1.4 + Math.random() * 1.4,
            tone: Math.random() < 0.06 ? 1 : 0,
          });
        }
        if (!frame) frame = requestAnimationFrame(tick);
      }
      last = { x: e.clientX, y: e.clientY };
    }

    function tick(now: number) {
      const dt = Math.min(0.05, prev ? (now - prev) / 1000 : 0.016);
      prev = now;
      ctx!.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = motes.length - 1; i >= 0; i--) {
        const m = motes[i]!;
        m.age += dt;
        const look = moteLook(m);
        if (look.done) {
          motes.splice(i, 1);
          continue;
        }
        ctx!.globalAlpha = look.alpha;
        ctx!.fillStyle = m.tone ? colors.blush : colors.sepia;
        ctx!.beginPath();
        ctx!.arc(look.x, look.y, look.size, 0, Math.PI * 2);
        ctx!.fill();
      }
      frame = motes.length ? requestAnimationFrame(tick) : 0;
      if (!motes.length) {
        prev = 0;
        ctx!.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    }

    // The colours come from the theme, so the swirl turns lamplight with the rest of the studio.
    const theme = new MutationObserver(() => (colors = readColors()));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const leave = () => (last = null);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("resize", size);
    document.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("resize", size);
      document.removeEventListener("pointerleave", leave);
    };
  }, [enabled, coarse]);

  if (!enabled) return null;
  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      data-cursor-swirl="on"
      className="pointer-events-none fixed inset-0 z-[60] h-full w-full"
    />
  );
}

function readColors() {
  const s = getComputedStyle(document.documentElement);
  return {
    sepia: s.getPropertyValue("--sepia-muted").trim() || "#806040",
    blush: s.getPropertyValue("--blush-deep").trim() || "#ddb8c2",
  };
}
