import {
  blend,
  checkContrast,
  hexToRgb,
  INK,
  PAPER,
  UNKNOWN_IMAGE,
  type ContrastReport,
  type Rgb,
} from "./contrast";

export const PRESETS = {
  paper: { label: "Paper grain", base: "#fcf5ec" },
  linen: { label: "Linen", base: "#f4e4d8" },
  watercolour: { label: "Watercolour wash", base: "#efd9d6" },
  night: { label: "Night sky", base: "#1c1916" },
} as const;
export type PresetId = keyof typeof PRESETS;

export const ORNAMENTS = ["none", "vine", "crescent", "arch", "quill"] as const;
export type OrnamentId = (typeof ORNAMENTS)[number];

export const TEMPLATES = {
  card: "Centred card",
  bleed: "Full bleed",
  polaroid: "Polaroid",
  letter: "Letter with seal",
  manuscript: "Manuscript page",
} as const;
export type TemplateId = keyof typeof TEMPLATES;

export const FONTS = {
  literata: { label: "Literata", css: '"Literata Variable", Georgia, serif' },
  fraunces: { label: "Fraunces Italic", css: '"Fraunces Variable", Georgia, serif', italic: true },
  cormorant: { label: "Cormorant Garamond", css: '"Cormorant Garamond Variable", Georgia, serif' },
  caveat: { label: "Handwritten", css: '"Caveat Variable", cursive' },
} as const;
export type FontId = keyof typeof FONTS;

export interface Aesthetic {
  background: {
    kind: "preset" | "image";
    preset: PresetId;
    url?: string;
    /** Average colour of the picture as measured in the browser, when known. */
    average?: string;
    /** 0 to 12 pixels of blur. */
    blur: number;
    /** Where the picture is anchored, 0 to 100 each way. */
    focal: { x: number; y: number };
  };
  overlay: { color: "ink" | "paper"; opacity: number };
  ornament: OrnamentId;
  template: TemplateId;
  font: FontId;
  align: "left" | "center" | "right";
  dropCap: boolean;
}

export const DEFAULT_AESTHETIC: Aesthetic = {
  background: { kind: "preset", preset: "paper", blur: 0, focal: { x: 50, y: 50 } },
  overlay: { color: "ink", opacity: 0 },
  ornament: "none",
  template: "card",
  font: "literata",
  align: "center",
  dropCap: false,
};

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;

/** Turns whatever the server holds (possibly empty or old) into a complete, safe look. */
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};

export function normaliseAesthetic(raw: unknown): Aesthetic {
  const r = obj(raw);
  const bg = obj(r.background);
  const ov = obj(r.overlay);
  const focal = obj(bg.focal);
  const url =
    typeof bg.url === "string" && /^(https:\/\/|\/api\/pictures\/)/.test(bg.url)
      ? bg.url
      : undefined;
  return {
    background: {
      kind: bg.kind === "image" && url ? "image" : "preset",
      preset: pick(bg.preset, Object.keys(PRESETS) as PresetId[], "paper"),
      url,
      average:
        typeof bg.average === "string" && /^#[0-9a-f]{6}$/i.test(bg.average)
          ? bg.average
          : undefined,
      blur: num(bg.blur, 0, 12, 0),
      focal: { x: num(focal.x, 0, 100, 50), y: num(focal.y, 0, 100, 50) },
    },
    overlay: { color: ov.color === "paper" ? "paper" : "ink", opacity: num(ov.opacity, 0, 0.9, 0) },
    ornament: pick(r.ornament, ORNAMENTS, "none"),
    template: pick(r.template, Object.keys(TEMPLATES) as TemplateId[], "card"),
    font: pick(r.font, Object.keys(FONTS) as FontId[], "literata"),
    align: pick(r.align, ["left", "center", "right"] as const, "center"),
    dropCap: r.dropCap === true,
  };
}

/** The colour under the text before the overlay: the preset's own, or the picture's average. */
export function baseColour(a: Aesthetic): Rgb {
  if (a.background.kind === "image")
    return a.background.average ? hexToRgb(a.background.average) : UNKNOWN_IMAGE;
  return hexToRgb(PRESETS[a.background.preset].base);
}

export function readability(a: Aesthetic): ContrastReport {
  return checkContrast(baseColour(a), a.overlay);
}

/** The colour of the area behind the text after the overlay, for templates that paint it. */
export const backdrop = (a: Aesthetic): Rgb =>
  blend(baseColour(a), a.overlay.color === "ink" ? INK : PAPER, a.overlay.opacity);

/** A poem's stanzas: blocks separated by blank lines, each a list of lines. */
export function stanzas(text: string): string[][] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((s) => s.split("\n").map((l) => l.trimEnd()))
    .filter((s) => s.some((l) => l.trim()));
}
