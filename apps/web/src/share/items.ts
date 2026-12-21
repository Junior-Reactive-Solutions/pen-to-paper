/** Turns a published novel or poem into what the share card needs. */
import { resolveCover } from "../features/Cover";
import { backdrop, FONTS, normaliseAesthetic, PRESETS } from "../features/poetry/aesthetic";
import type { PublicBookDetail, PublicPoem } from "../lib/public";
import { openingLines, TOKENS, type ShareItem } from "./card";

const CLOTH: Record<string, { fill: string; text: string }> = {
  ink: { fill: TOKENS.ink, text: TOKENS.paper },
  sepia: { fill: TOKENS.sepia, text: TOKENS.paper },
  vandyke: { fill: TOKENS.vandyke, text: TOKENS.paper },
  wash: { fill: TOKENS.wash, text: TOKENS.ink },
};

const origin = () => (typeof window === "undefined" ? "" : window.location.origin);

export function novelItem(b: PublicBookDetail): ShareItem {
  const c = resolveCover(b.title, b.coverStyle);
  return {
    kind: "novel",
    title: b.title,
    author: b.author ?? "Pen to Paper",
    slug: b.slug,
    url: `${origin()}/read/n/${b.slug}`,
    picture: c.kind === "image" ? c.url : undefined,
    plain: c.kind === "cloth" ? CLOTH[c.cloth]! : CLOTH.ink!,
  };
}

export function poemItem(p: PublicPoem): ShareItem {
  const a = normaliseAesthetic(p.aesthetic);
  const image = a.background.kind === "image" ? a.background.url : undefined;
  const [r, g, b] = backdrop(a);
  // Light words on a dark page, dark words on a light one.
  const dark = 0.2126 * r + 0.7152 * g + 0.0722 * b < 140;
  const fill = image ? (a.background.average ?? TOKENS.ink) : PRESETS[a.background.preset].base;
  return {
    kind: "poem",
    title: p.title,
    author: p.author ?? "Pen to Paper",
    slug: p.slug,
    url: `${origin()}/read/p/${p.slug}`,
    picture: image,
    average: a.background.average ?? (image ? undefined : fill),
    plain: { fill, text: dark ? TOKENS.paper : TOKENS.ink },
    lines: openingLines(p.contentText ?? ""),
    font: FONTS[a.font].css,
    italic: "italic" in FONTS[a.font],
    veil: {
      colour: a.overlay.color === "ink" ? TOKENS.ink : TOKENS.paper,
      // A picture always gets a little shade so the words read on it.
      opacity: image ? Math.max(a.overlay.opacity, dark ? 0.35 : 0) : a.overlay.opacity,
    },
  };
}
