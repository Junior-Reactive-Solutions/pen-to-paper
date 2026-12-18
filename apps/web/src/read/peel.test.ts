import { describe, expect, it } from "vitest";
import { clipPath, dragCompletes, dragProgress, foldGradient, peelAt, type Point } from "./peel";

const W = 400;
const H = 600;
const area = (pts: Point[]) =>
  Math.abs(
    pts.reduce((sum, [x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length]!;
      return sum + x * ny - nx * y;
    }, 0) / 2,
  );
const place = (m: number[], [x, y]: Point) => [
  m[0]! * x + m[2]! * y + m[4]!,
  m[1]! * x + m[3]! * y + m[5]!,
];

describe("peelAt", () => {
  it("leaves the page whole at the start and gone at the end", () => {
    expect(area(peelAt(0, W, H).front)).toBeCloseTo(W * H, -3);
    expect(area(peelAt(1, W, H).front)).toBeLessThan(1);
  });

  it("keeps only the near side of the fold, which is the left-hand page at the end", () => {
    const xs = (p: number) => peelAt(p, W, H).near.map(([x]) => x);
    expect(Math.max(...xs(1))).toBeCloseTo(0, 3);
    expect(Math.min(...xs(1))).toBeLessThan(-W);
    expect(Math.max(...xs(0.1))).toBeGreaterThan(W * 0.9);
  });

  it("lays the back of the page exactly over the left-hand page when done", () => {
    const { matrix } = peelAt(1, W, H);
    const [x0, y0] = place(matrix, [0, 0]);
    const [x1, y1] = place(matrix, [W, H]);
    expect(x0).toBeCloseTo(-W, 3);
    expect(y0).toBeCloseTo(0, 3);
    expect(x1).toBeCloseTo(0, 3);
    expect(y1).toBeCloseTo(H, 3);
  });

  it("carries the bottom outer corner in an arc, lifting as it crosses", () => {
    // That corner is the bottom left of the page on the back.
    const [x, y] = place(peelAt(0.5, W, H).matrix, [0, H]);
    expect(x).toBeCloseTo(0, 3);
    expect(y).toBeCloseTo(H - W * 0.62, 3);
  });

  it("casts no shadow once the page lies flat", () => {
    expect(peelAt(0, W, H).lift).toBeLessThan(0.01);
    expect(peelAt(1, W, H).lift).toBe(0);
    expect(peelAt(0.5, W, H).lift).toBe(1);
  });
});

describe("css", () => {
  it("writes a polygon, and hides a shape with no area", () => {
    expect(
      clipPath([
        [0, 0],
        [10, 0],
        [10, 5],
      ]),
    ).toBe("polygon(0.00px 0.00px, 10.00px 0.00px, 10.00px 5.00px)");
    expect(clipPath([])).toBe("polygon(0 0, 0 0, 0 0)");
  });

  it("starts a gradient on the fold", () => {
    expect(
      foldGradient([100, 300], [1, 0], W, H, [
        ["red", 0],
        ["blue", 50],
      ]),
    ).toBe("linear-gradient(1.5708rad, red 100.0px, blue 150.0px)");
  });
});

describe("dragging", () => {
  it("follows the finger in the direction of the turn", () => {
    expect(dragProgress(-200, "next", 400, 1)).toBe(0.5);
    expect(dragProgress(200, "prev", 400, 1)).toBe(0.5);
    expect(dragProgress(50, "next", 400, 1)).toBe(0);
    expect(dragProgress(-340, "next", 400, 2)).toBe(0.5);
  });

  it("finishes past a third or on a flick, and falls back otherwise", () => {
    expect(dragCompletes(0.5, -200, "next", 0)).toBe(true);
    expect(dragCompletes(0.1, -40, "next", 0)).toBe(false);
    expect(dragCompletes(0.1, -40, "next", -0.8)).toBe(true);
    expect(dragCompletes(0.1, 40, "prev", 0.8)).toBe(true);
    expect(dragCompletes(0.6, -240, "next", 0.5)).toBe(false);
  });
});
