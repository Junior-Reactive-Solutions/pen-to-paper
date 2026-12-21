/** Draws the share card on a canvas and returns it as a PNG. Browser only. */
import {
  CARD_H,
  CARD_W,
  cardPalette,
  mix,
  TOKENS,
  wrap,
  type BackgroundId,
  type ShareItem,
} from "./card";

const DISPLAY = '"Fraunces Variable", Georgia, serif';
const UI = '"Figtree Variable", system-ui, sans-serif';

const pictures = new Map<string, Promise<HTMLImageElement | null>>();

/** Loads a picture once. A picture that will not allow drawing (no CORS) counts as none. */
export function loadPicture(url: string): Promise<HTMLImageElement | null> {
  let p = pictures.get(url);
  if (!p) {
    p = new Promise((done) => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.decoding = "async";
      im.onload = () => done(im);
      im.onerror = () => done(null);
      im.src = url;
    });
    pictures.set(url, p);
  }
  return p;
}

/** The picture's average colour as hex, or undefined if it cannot be read. */
export function averageOf(im: HTMLImageElement): string | undefined {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 12;
    const g = c.getContext("2d");
    if (!g) return undefined;
    g.drawImage(im, 0, 0, 12, 12);
    const d = g.getImageData(0, 0, 12, 12).data;
    let r = 0,
      gr = 0,
      b = 0;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i]!;
      gr += d[i + 1]!;
      b += d[i + 2]!;
    }
    const n = d.length / 4;
    return `#${[r, gr, b]
      .map((v) =>
        Math.round(v / n)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  } catch {
    return undefined;
  }
}

async function fontsReady(item: ShareItem) {
  if (!document.fonts?.load) return;
  const wanted = [`600 64px ${DISPLAY}`, `400 44px ${UI}`, `600 34px ${UI}`];
  if (item.font) wanted.push(`${item.italic ? "italic " : ""}48px ${item.font}`);
  await Promise.all(wanted.map((f) => document.fonts.load(f).catch(() => undefined)));
}

/** Draws `im` to fill the box, cropped like object-fit: cover. */
function cover(
  g: CanvasRenderingContext2D,
  im: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const sw = w / s;
  const sh = h / s;
  g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}

function rounded(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export interface DrawnCard {
  blob: Blob;
  /** The colour Cover glow uses, as measured from the picture. */
  average?: string;
}

export async function drawCard(item: ShareItem, bg: BackgroundId): Promise<DrawnCard> {
  const [im] = await Promise.all([
    item.picture ? loadPicture(item.picture) : null,
    fontsReady(item),
  ]);
  const average = item.average ?? (im ? averageOf(im) : undefined) ?? item.plain.fill;
  const pal = cardPalette(bg, average);

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("This browser cannot draw the card.");

  // Background
  const grad = g.createLinearGradient(0, 0, 0, CARD_H);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, bg === "glow" ? mix(pal.top, pal.bottom, 0.6) : pal.bottom);
  grad.addColorStop(1, pal.bottom);
  g.fillStyle = pal.bottom;
  g.fillRect(0, 0, CARD_W, CARD_H);
  g.fillStyle = grad;
  g.fillRect(0, 0, CARD_W, CARD_H);

  // Card measurements
  const cardW = 908;
  const pad = 48;
  const inner = cardW - pad * 2;
  const artW = item.kind === "novel" ? Math.round(inner * 0.7) : inner;
  const artH = item.kind === "novel" ? Math.round(artW * 1.5) : inner;
  g.font = `600 64px ${DISPLAY}`;
  const titleLines = wrap((s) => g.measureText(s).width, item.title || "Untitled", inner, 2);
  const metaH = 44 + titleLines.length * 76 + 10 + 52 + 40 + 40 + 40 + 44;
  const cardH = pad + artH + metaH;
  const cx = (CARD_W - cardW) / 2;
  const cy = Math.round((CARD_H - cardH) / 2);

  if (pal.lifted) {
    g.save();
    g.shadowColor = "rgba(73, 48, 32, 0.22)";
    g.shadowBlur = 60;
    g.shadowOffsetY = 24;
    rounded(g, cx, cy, cardW, cardH, 40);
    g.fillStyle = pal.card;
    g.fill();
    g.restore();
    g.strokeStyle = TOKENS.line;
    g.lineWidth = 2;
    rounded(g, cx, cy, cardW, cardH, 40);
    g.stroke();
  } else {
    rounded(g, cx, cy, cardW, cardH, 40);
    g.fillStyle = pal.card;
    g.fill();
  }

  // Art
  const ax = cx + (cardW - artW) / 2;
  const ay = cy + pad;
  g.save();
  rounded(g, ax, ay, artW, artH, 22);
  g.clip();
  g.fillStyle = item.plain.fill;
  g.fillRect(ax, ay, artW, artH);
  if (im) cover(g, im, ax, ay, artW, artH);
  if (item.kind === "poem") {
    const veil = item.veil;
    if (veil && veil.opacity > 0) {
      g.globalAlpha = veil.opacity;
      g.fillStyle = veil.colour;
      g.fillRect(ax, ay, artW, artH);
      g.globalAlpha = 1;
    }
    const lines = item.lines ?? [];
    let size = 50;
    g.font = `${item.italic ? "italic " : ""}${size}px ${item.font ?? DISPLAY}`;
    const widest = () => Math.max(0, ...lines.map((l) => g.measureText(l).width));
    while (size > 30 && widest() > artW - 96) {
      size -= 2;
      g.font = `${item.italic ? "italic " : ""}${size}px ${item.font ?? DISPLAY}`;
    }
    const lh = size * 1.55;
    let y = ay + artH / 2 - ((lines.length - 1) * lh) / 2;
    g.fillStyle = item.plain.text;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (im) {
      g.shadowColor = "rgba(0,0,0,0.45)";
      g.shadowBlur = 16;
    }
    for (const l of lines) {
      g.fillText(l, ax + artW / 2, y);
      y += lh;
    }
    g.shadowBlur = 0;
  } else if (!im) {
    g.fillStyle = item.plain.text;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `600 52px ${DISPLAY}`;
    const lines = wrap((s) => g.measureText(s).width, item.title || "Untitled", artW - 80, 4);
    lines.forEach((l, i) =>
      g.fillText(l, ax + artW / 2, ay + artH / 2 + (i - (lines.length - 1) / 2) * 64),
    );
  }
  g.restore();

  // Words
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  const tx = cx + pad;
  let y = ay + artH + 44 + 58;
  g.fillStyle = pal.title;
  g.font = `600 64px ${DISPLAY}`;
  for (const l of titleLines) {
    g.fillText(l, tx, y);
    y += 76;
  }
  y += 10 - 76 + 52;
  g.fillStyle = pal.text;
  g.globalAlpha = 0.85;
  g.font = `400 44px ${UI}`;
  g.fillText(item.author, tx, y);
  g.globalAlpha = 1;
  y += 64;
  g.fillStyle = pal.accent;
  g.font = `600 30px ${UI}`;
  if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = "4px";
  g.fillText(item.kind === "novel" ? "NOVEL" : "POEM", tx, y);
  if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
  y += 70;
  g.font = `600 40px ${DISPLAY}`;
  g.fillText("Pen to Paper", tx, y);

  return new Promise<DrawnCard>((done, fail) =>
    canvas.toBlob(
      (b) => (b ? done({ blob: b, average }) : fail(new Error("The card could not be made."))),
      "image/png",
    ),
  );
}
