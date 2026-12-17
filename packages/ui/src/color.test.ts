import { describe, expect, it } from "vitest";
import { contrastRatio, oklchToSrgb, toHex } from "./color";

describe("color", () => {
  it("converts white and black", () => {
    expect(toHex([1, 0, 0])).toBe("#ffffff");
    expect(toHex([0, 0, 0])).toBe("#000000");
  });

  it("converts the paper colour back to its hex", () => {
    expect(toHex([0.973, 0.014, 74.4])).toBe("#fcf5ec");
  });

  it("measures WCAG contrast", () => {
    expect(contrastRatio([1, 0, 0], [0, 0, 0])).toBeCloseTo(21, 1);
    expect(contrastRatio([0.5, 0.05, 60], [0.5, 0.05, 60])).toBeCloseTo(1, 5);
  });

  it("keeps channels inside 0..1 for out-of-gamut colours", () => {
    for (const v of oklchToSrgb([0.7, 0.4, 140])) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });
});
