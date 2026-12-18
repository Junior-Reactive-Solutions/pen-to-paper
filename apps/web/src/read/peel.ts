/**
 * The geometry of the corner peel. The bottom outer corner of the right-hand page is picked up and
 * carried over the spine; the paper folds along the line halfway between the corner's old place
 * and its new one. Everything is worked out from how far the turn has gone (0 to 1), so a finger
 * can drive it, a turn back is the same turn run in reverse, and it can be tested without a browser.
 */
export type Point = readonly [number, number];

export interface Peel {
  /** What is left of the lifted page's front, in page coordinates. */
  front: Point[];
  /**
   * Everything on the near side of the fold, with room around the book for a shadow. The back of
   * the page, placed by `matrix` and cut to this, is the flap.
   */
  near: Point[];
  /** Places the back of the page: the six values of a CSS matrix(). */
  matrix: [number, number, number, number, number, number];
  /** A point on the fold, and the direction from it towards the lifted corner's old place. */
  fold: { at: Point; towards: Point };
  /** How strong the shadows are, 0 (lying flat) to 1 (well lifted). */
  lift: number;
}

/** Space around the book for the flap's shadow, in pixels. */
const ROOM = 40;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function peelAt(progress: number, w: number, h: number): Peel {
  // At exactly 0 the corner has not moved and there is no fold line to speak of.
  const p = Math.min(1, Math.max(0.0005, progress));
  // The corner's path is an arc, so it lifts as it crosses.
  const cx = w * Math.cos(Math.PI * p);
  const cy = h - w * 0.62 * Math.sin(Math.PI * p);
  const dist = Math.hypot(w - cx, h - cy);
  const nx = (w - cx) / dist;
  const ny = (h - cy) / dist;
  const mx = (w + cx) / 2;
  const my = (h + cy) / 2;
  const page: Point[] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const around: Point[] = [
    [-w - ROOM, -ROOM],
    [w + ROOM, -ROOM],
    [w + ROOM, h + ROOM],
    [-w - ROOM, h + ROOM],
  ];
  const side = ([x, y]: Point) => (x - mx) * nx + (y - my) * ny;
  // The back of the page is its mirror image reflected in the fold, which leaves text readable.
  const t = 2 * (mx * nx + my * ny);
  const a = 1 - 2 * nx * nx;
  const b = -2 * nx * ny;
  const d = 1 - 2 * ny * ny;
  return {
    front: clip(page, (q) => -side(q)),
    near: clip(around, (q) => -side(q)),
    matrix: [-a, -b, b, d, a * w + t * nx, b * w + t * ny],
    fold: { at: [mx, my], towards: [nx, ny] },
    lift: Math.min(1, dist / (w * 0.5)) * clamp01((1 - p) * 5),
  };
}

/** The part of a polygon where `inside` is not negative. */
function clip(points: Point[], inside: (p: Point) => number): Point[] {
  const out: Point[] = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length]!;
    const da = inside(a);
    const db = inside(b);
    if (da >= 0) out.push(a);
    if (da * db < 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}

/** A CSS clip-path for a polygon; one with no area hides the element. */
export function clipPath(points: Point[]): string {
  if (points.length < 3) return "polygon(0 0, 0 0, 0 0)";
  return `polygon(${points.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(", ")})`;
}

/**
 * A CSS gradient that starts on the fold and runs in direction `towards`. Stops are distances from
 * the fold in pixels.
 */
export function foldGradient(
  at: Point,
  towards: Point,
  w: number,
  h: number,
  stops: readonly (readonly [color: string, px: number])[],
): string {
  const angle = Math.atan2(towards[0], -towards[1]);
  const length = Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle));
  const start = length / 2 + (at[0] - w / 2) * towards[0] + (at[1] - h / 2) * towards[1];
  const list = stops.map(([color, px]) => `${color} ${(start + px).toFixed(1)}px`).join(", ");
  return `linear-gradient(${angle.toFixed(4)}rad, ${list})`;
}

/** How far a sideways drag has taken the turn, 0 to 1. A spread has further to travel. */
export function dragProgress(dx: number, turn: "next" | "prev", pageW: number, perView: 1 | 2) {
  const along = turn === "next" ? -dx : dx;
  return clamp01(along / (pageW * (perView === 2 ? 1.7 : 1)));
}

/** On letting go: a flick or a third of the way turns the page, unless it is being pushed back. */
export function dragCompletes(done: number, dx: number, turn: "next" | "prev", velocity: number) {
  const speed = turn === "next" ? -velocity : velocity;
  if (speed < -0.2) return false;
  return done > 0.33 || (speed > 0.35 && Math.abs(dx) > 20);
}
