export type Rgb = readonly [number, number, number];

export const INK: Rgb = [0x1d, 0x1c, 0x21];
export const PAPER: Rgb = [0xfc, 0xf5, 0xec];
export const LAMP_TEXT: Rgb = [0xf3, 0xe9, 0xdc];
/** An unknown picture is assumed to be this mid-tone, the hardest case for any text. */
export const UNKNOWN_IMAGE: Rgb = [0x80, 0x80, 0x80];

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? [...h].map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgbToCss = ([r, g, b]: Rgb) => `rgb(${r} ${g} ${b})`;

export function luminance([r, g, b]: Rgb): number {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** The colour seen once a tint of `overlay` at `opacity` (0 to 1) is laid over `base`. */
export function blend(base: Rgb, overlay: Rgb, opacity: number): Rgb {
  const o = Math.max(0, Math.min(1, opacity));
  return [0, 1, 2].map((i) => Math.round(base[i]! * (1 - o) + overlay[i]! * o)) as unknown as Rgb;
}

export const MIN_CONTRAST = 4.5;

export interface ContrastReport {
  /** The text colour that reads best on this background. */
  text: Rgb;
  ratio: number;
  ok: boolean;
  /** When not ok: the smallest overlay strength (0 to 1) that makes it readable, and its colour. */
  fix?: { overlay: "ink" | "paper"; opacity: number };
}

/**
 * Checks whether a poem can be read on a background once the overlay is applied. The text colour is
 * chosen for the reader (ink or paper, whichever stands out more), so a warning only appears when
 * neither can do the job, typically a mid-tone picture with no overlay.
 */
export function checkContrast(
  base: Rgb,
  overlay: { color: "ink" | "paper"; opacity: number },
): ContrastReport {
  const tint = overlay.color === "ink" ? INK : PAPER;
  const bg = blend(base, tint, overlay.opacity);
  const best = [INK, LAMP_TEXT]
    .map((t) => ({ text: t, ratio: contrast(t, bg) }))
    .sort((a, b) => b.ratio - a.ratio)[0]!;
  if (best.ratio >= MIN_CONTRAST) return { ...best, ok: true };
  // Suggest the lightest tint that fixes it, trying a dark wash first, then a pale one.
  for (const [name, tintRgb, text] of [
    ["ink", INK, LAMP_TEXT],
    ["paper", PAPER, INK],
  ] as const) {
    for (let step = 1; step <= 18; step++) {
      const opacity = step * 0.05;
      if (contrast(text, blend(base, tintRgb, opacity)) >= MIN_CONTRAST) {
        return {
          ...best,
          ok: false,
          fix: { overlay: name, opacity: Math.round(opacity * 100) / 100 },
        };
      }
    }
  }
  return { ...best, ok: false };
}
