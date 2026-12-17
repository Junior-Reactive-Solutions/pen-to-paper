import { describe, expect, it } from "vitest";
import {
  blend,
  checkContrast,
  contrast,
  hexToRgb,
  INK,
  MIN_CONTRAST,
  PAPER,
  UNKNOWN_IMAGE,
} from "./contrast";

describe("contrast", () => {
  it("matches the published black on white ratio of 21", () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 1);
  });
  it("is the same either way round", () => {
    expect(contrast(INK, PAPER)).toBeCloseTo(contrast(PAPER, INK), 6);
  });
  it("parses short and long hex", () => {
    expect(hexToRgb("#fff")).toEqual([255, 255, 255]);
    expect(hexToRgb("#1d1c21")).toEqual([0x1d, 0x1c, 0x21]);
  });
  it("blends towards the overlay", () => {
    expect(blend([0, 0, 0], [255, 255, 255], 0.5)).toEqual([128, 128, 128]);
    expect(blend([10, 20, 30], [255, 255, 255], 0)).toEqual([10, 20, 30]);
  });
});

describe("checkContrast", () => {
  it("is fine on the paper preset with the colour chosen for her", () => {
    const r = checkContrast(PAPER, { color: "ink", opacity: 0 });
    expect(r.ok).toBe(true);
    expect(r.ratio).toBeGreaterThanOrEqual(MIN_CONTRAST);
  });

  it("is fine on a dark night background too, by switching to pale text", () => {
    expect(checkContrast([0x1c, 0x19, 0x16], { color: "ink", opacity: 0 }).ok).toBe(true);
  });

  it("warns on a mid-tone picture with no overlay", () => {
    const r = checkContrast(UNKNOWN_IMAGE, { color: "ink", opacity: 0 });
    expect(r.ok).toBe(false);
    expect(r.ratio).toBeLessThan(MIN_CONTRAST);
  });

  it("suggests an overlay strength that really does fix the warning", () => {
    const r = checkContrast(UNKNOWN_IMAGE, { color: "ink", opacity: 0 });
    expect(r.fix).toBeDefined();
    const after = checkContrast(UNKNOWN_IMAGE, { color: r.fix!.overlay, opacity: r.fix!.opacity });
    expect(after.ok).toBe(true);
  });

  it("clears the warning once the overlay is strong enough", () => {
    expect(checkContrast(UNKNOWN_IMAGE, { color: "ink", opacity: 0.7 }).ok).toBe(true);
  });

  it("picks the lightest fix, not the heaviest", () => {
    const r = checkContrast(UNKNOWN_IMAGE, { color: "ink", opacity: 0 });
    expect(r.fix!.opacity).toBeLessThan(0.7);
  });
});
