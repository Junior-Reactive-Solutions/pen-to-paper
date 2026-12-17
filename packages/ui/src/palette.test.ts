import { describe, expect, it } from "vitest";
import { contrastRatio } from "./color";
import { CONTRAST_PAIRS, LAMPLIGHT, PAPER } from "./palette";

describe.each([
  ["Paper", PAPER],
  ["Lamplight", LAMPLIGHT],
] as const)("%s contrast", (_name, theme) => {
  it.each(CONTRAST_PAIRS)("$fg on $bg reaches $min:1", ({ fg, bg, min }) => {
    expect(contrastRatio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(min);
  });
});
