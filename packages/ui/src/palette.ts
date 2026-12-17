import type { Oklch } from "./color";

/**
 * Every colour in Pen to Paper ("Ink, Sepia & Paper", D-010), as OKLCH.
 * tokens.css must match these numbers; palette.test.ts enforces it.
 */
export const PAPER = {
  paper: [0.973, 0.014, 74.4], // #fcf5ec, 60 %
  page: [1, 0, 89.9], // #ffffff, 60 %
  "sepia-wash": [0.928, 0.024, 59.4], // #f4e4d8, 30 %
  "sepia-line": [0.865, 0.033, 67.4], // #e2cfbc, 30 %, decorative only
  "sepia-muted": [0.514, 0.062, 66], // #806040, secondary text
  sepia: [0.395, 0.067, 67.7], // #5e3f1b, body text
  vandyke: [0.335, 0.045, 53.2], // #493020
  ink: [0.23, 0.01, 294.8], // #1d1c21, 10 %
  "ink-soft": [0.336, 0.007, 308.2], // #38363a
  blush: [0.845, 0.062, 8.4], // #f1bcc4, at most 2 % of a screen
  "blush-deep": [0.818, 0.044, 0.1], // #ddb8c2
  "on-blush": [0.23, 0.01, 294.8], // text on blush, same in both themes
  danger: [0.46, 0.171, 22.5], // #a21727
} as const satisfies Record<string, Oklch>;

export type TokenName = keyof typeof PAPER;

/** Tokens the dark theme overrides. Everything else is shared with Paper. */
export const LAMPLIGHT_OVERRIDES = {
  paper: [0.216, 0.007, 67.4], // #1c1916
  page: [0.26, 0.019, 59.7], // #2b221b
  "sepia-wash": [0.306, 0.028, 59.6], // #3a2c21
  "sepia-line": [0.362, 0.031, 60.7], // #4a3a2d
  "sepia-muted": [0.881, 0.058, 78.8], // #edd4ad
  sepia: [0.938, 0.02, 74.7], // #f3e9dc
  vandyke: [0.938, 0.02, 74.7],
  ink: [0.938, 0.02, 74.7],
  "ink-soft": [0.865, 0.033, 67.4],
  danger: [0.705, 0.171, 22.5],
} as const satisfies Partial<Record<TokenName, Oklch>>;

export const LAMPLIGHT: Record<TokenName, Oklch> = { ...PAPER, ...LAMPLIGHT_OVERRIDES };

const TEXT: TokenName[] = ["sepia", "sepia-muted", "vandyke", "ink", "danger"];
const SURFACES: TokenName[] = ["paper", "page", "sepia-wash"];

/** Pairs that carry text. All must reach WCAG AA (4.5:1) in both themes. */
export const CONTRAST_PAIRS: ReadonlyArray<{ fg: TokenName; bg: TokenName; min: number }> = [
  ...TEXT.flatMap((fg) => SURFACES.map((bg) => ({ fg, bg, min: 4.5 }))),
  { fg: "on-blush", bg: "blush", min: 4.5 },
  { fg: "paper", bg: "ink", min: 4.5 }, // primary buttons
];
