/**
 * The picture a reader shares: a 1080 by 1920 story card with the cover (or the poem's opening
 * lines), the title, the author and the site's name. Pure helpers live here so they can be tested;
 * the drawing itself needs a real canvas.
 */
import { stanzas } from "../features/poetry/aesthetic";

export const CARD_W = 1080;
export const CARD_H = 1920;

export const BACKGROUNDS = [
  { id: "paper", label: "Paper" },
  { id: "lamplight", label: "Lamplight" },
  { id: "glow", label: "Cover glow" },
] as const;
export type BackgroundId = (typeof BACKGROUNDS)[number]["id"];

/** Token colours, as hex, for drawing on a canvas where CSS variables do not reach. */
export const TOKENS = {
  paper: "#fcf5ec",
  page: "#ffffff",
  wash: "#f4e4d8",
  line: "#e2cfbc",
  sepia: "#5e3f1b",
  vandyke: "#493020",
  ink: "#1d1c21",
  night: "#1c1916",
  nightPage: "#2b221b",
  nightText: "#f3e9dc",
  nightMuted: "#edd4ad",
} as const;

export interface CardPalette {
  top: string;
  bottom: string;
  card: string;
  title: string;
  text: string;
  accent: string;
  /** A soft shadow under the card, for the light background. */
  lifted: boolean;
}

const HEX = /^#([0-9a-f]{6})$/i;

/** Mixes two hex colours in sRGB: t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const pa = HEX.exec(a)?.[1];
  const pb = HEX.exec(b)?.[1];
  if (!pa || !pb) return a;
  const out = [0, 2, 4].map((i) => {
    const x = parseInt(pa.slice(i, i + 2), 16);
    const y = parseInt(pb.slice(i, i + 2), 16);
    return Math.round(x + (y - x) * t)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${out.join("")}`;
}

/** The colours of each background. Cover glow takes its colour from the picture. */
export function cardPalette(bg: BackgroundId, average?: string): CardPalette {
  if (bg === "paper")
    return {
      top: TOKENS.wash,
      bottom: TOKENS.wash,
      card: TOKENS.page,
      title: TOKENS.ink,
      text: TOKENS.sepia,
      accent: TOKENS.sepia,
      lifted: true,
    };
  if (bg === "lamplight")
    return {
      top: TOKENS.night,
      bottom: TOKENS.night,
      card: TOKENS.nightPage,
      title: TOKENS.nightText,
      text: TOKENS.nightText,
      accent: TOKENS.nightMuted,
      lifted: false,
    };
  const base = average && HEX.test(average) ? average : TOKENS.sepia;
  return {
    top: base,
    bottom: TOKENS.night,
    // Never more than 30 % of the picture's colour, so light text always reads on the card.
    card: mix(TOKENS.night, base, 0.3),
    title: TOKENS.nightText,
    text: TOKENS.nightText,
    accent: TOKENS.nightMuted,
    lifted: false,
  };
}

/** The opening of a poem for the card: the first stanza, at most four lines. */
export function openingLines(text: string, max = 4): string[] {
  const first = stanzas(text)[0] ?? [];
  const lines = first.filter((l) => l.trim()).slice(0, max);
  if (first.length > max && lines.length) lines[lines.length - 1] += "…";
  return lines;
}

/** Breaks text into lines no wider than `width`, at most `max` lines, the last one ending in "…" if cut. */
export function wrap(
  measure: (s: string) => number,
  text: string,
  width: number,
  max: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && measure(next) > width) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1]!;
  while (last.includes(" ") && measure(`${last}…`) > width)
    last = last.slice(0, last.lastIndexOf(" "));
  kept[max - 1] = `${last}…`;
  return kept;
}

export interface ShareItem {
  kind: "novel" | "poem";
  title: string;
  author: string;
  url: string;
  slug: string;
  /** The cover, or the poem's background picture. */
  picture?: string;
  /** A known average colour of the picture, if any. */
  average?: string;
  /** With no picture: the fill and text colours for the art. */
  plain: { fill: string; text: string };
  /** Poems only. */
  lines?: string[];
  font?: string;
  italic?: boolean;
  veil?: { colour: string; opacity: number };
}

/** The words that travel with the picture, with the link at the end so every app keeps it. */
export function shareText(item: ShareItem): string {
  const what = item.kind === "novel" ? "Read" : "Read the poem";
  return `${what} "${item.title || "Untitled"}" by ${item.author} on Pen to Paper: ${item.url}`;
}

export const fileName = (item: ShareItem) => `${item.slug || "pen-to-paper"}.png`;
