import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  bloomMotes,
  CursorSwirl,
  isTap,
  moteLook,
  motesForDistance,
  type Mote,
} from "./CursorSwirl";
import { MotionPrefsProvider } from "./prefs";

const mote = (over: Partial<Mote> = {}): Mote => ({
  x: 100,
  y: 100,
  age: 0,
  life: 0.8,
  phase: 0,
  spin: 3,
  reach: 10,
  size: 2,
  tone: 0,
  ...over,
});

describe("moteLook", () => {
  it("starts at the cursor, small and faint, and opens into a spiral", () => {
    const start = moteLook(mote());
    expect(start.x).toBeCloseTo(100);
    expect(start.alpha).toBeLessThanOrEqual(0.5);
    const mid = moteLook(mote({ age: 0.4 }));
    expect(Math.hypot(mid.x - 100, mid.y - 100)).toBeGreaterThan(3);
    expect(Math.hypot(mid.x - 100, mid.y - 100)).toBeLessThanOrEqual(10);
  });

  it("never reaches further than its reach, so the swirl stays close to the cursor", () => {
    for (let age = 0; age <= 0.8; age += 0.05) {
      const l = moteLook(mote({ age }));
      expect(Math.hypot(l.x - 100, l.y - 100)).toBeLessThanOrEqual(10.0001);
    }
  });

  it("fades out completely and is done at the end of its life", () => {
    const end = moteLook(mote({ age: 0.8 }));
    expect(end.done).toBe(true);
    expect(end.alpha).toBe(0);
    expect(moteLook(mote({ age: 0.2 })).done).toBe(false);
  });

  it("is never more visible than half strength", () => {
    expect(moteLook(mote()).alpha).toBeLessThanOrEqual(0.5);
  });
});

describe("motesForDistance", () => {
  it("releases nothing for a tiny move but remembers it", () => {
    const r = motesForDistance(10, 0);
    expect(r.count).toBe(0);
    expect(motesForDistance(10, r.carry).count).toBe(1);
  });

  it("never releases more than two at once, however fast the cursor flies", () => {
    expect(motesForDistance(5000, 0).count).toBe(2);
  });
});

describe("CursorSwirl", () => {
  it("is not drawn when the reader prefers reduced motion", () => {
    const { container } = render(
      <MotionPrefsProvider value={{ reduced: true }}>
        <CursorSwirl />
      </MotionPrefsProvider>,
    );
    expect(container.querySelector("canvas")).toBeNull();
  });

  it("is drawn on touch screens too, for the tap bloom", () => {
    const { container } = render(
      <MotionPrefsProvider value={{ coarse: true }}>
        <CursorSwirl />
      </MotionPrefsProvider>,
    );
    expect(container.querySelector("canvas")).not.toBeNull();
  });

  it("is hidden from screen readers and ignores the pointer when on", () => {
    const { container } = render(
      <MotionPrefsProvider value={{ reduced: false, coarse: false }}>
        <CursorSwirl />
      </MotionPrefsProvider>,
    );
    const c = container.querySelector("canvas")!;
    expect(c).toHaveAttribute("aria-hidden", "true");
    expect(c.className).toContain("pointer-events-none");
  });
});

describe("the tap bloom", () => {
  it("releases a small ring that stays close to the finger and fades", () => {
    const ring = bloomMotes(50, 60, () => 0.5);
    expect(ring).toHaveLength(9);
    for (const m of ring) {
      expect(m.reach).toBeLessThanOrEqual(24);
      const end = moteLook({ ...m, age: m.life });
      expect(end.alpha).toBe(0);
    }
    // The ring starts evenly spread around the tap.
    const phases = ring.map((m) => m.phase);
    expect(new Set(phases.map((p) => Math.round(p))).size).toBeGreaterThan(4);
  });

  it("blooms only for a short, still tap, never a scroll or a long press", () => {
    const at = { x: 10, y: 10, t: 0 };
    expect(isTap(at, { x: 12, y: 13, t: 120 })).toBe(true);
    expect(isTap(at, { x: 10, y: 80, t: 120 })).toBe(false);
    expect(isTap(at, { x: 10, y: 10, t: 900 })).toBe(false);
  });
});
