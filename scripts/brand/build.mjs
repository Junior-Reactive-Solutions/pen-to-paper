/* global document, console */
// Renders the brand images (favicons, app icons, Open Graph cards) from the design tokens.
// Run: pnpm brand. Needs Chrome or Edge installed; no download. Output goes to apps/web/public.
import { chromium } from "playwright-core";
import { existsSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = join(root, "apps", "web", "public");
const fontDir = (pkg) =>
  join(root, "apps", "web", "node_modules", "@fontsource-variable", pkg, "files");
const b64 = (p) => readFileSync(p).toString("base64");

// Palette (packages/ui/src/palette.ts, Paper theme)
const C = {
  paper: "#fcf5ec",
  page: "#ffffff",
  wash: "#f4e4d8",
  line: "#e2cfbc",
  sepia: "#5e3f1b",
  muted: "#806040",
  vandyke: "#493020",
  ink: "#1d1c21",
  blush: "#f1bcc4",
};

const fonts = `
@font-face{font-family:"Fraunces";font-style:italic;font-weight:100 900;src:url(data:font/woff2;base64,${b64(join(fontDir("fraunces"), "fraunces-latin-wght-italic.woff2"))}) format("woff2")}
@font-face{font-family:"Figtree";font-weight:300 900;src:url(data:font/woff2;base64,${b64(join(fontDir("figtree"), "figtree-latin-wght-normal.woff2"))}) format("woff2")}`;

/** The nib, with explicit colours so it works outside the app. */
const nib = (fill, cut, swash, size) => `
<svg viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
  <path d="M32 6 L43 27 C43 34 38.5 39 32 42 C25.5 39 21 34 21 27 Z" fill="${fill}"/>
  <path d="M32 6 V33" stroke="${cut}" stroke-width="2.4" stroke-linecap="round"/>
  <circle cx="32" cy="29" r="2.8" fill="${cut}"/>
  <path d="M14 52 C23 46 38 58 50 51" fill="none" stroke="${swash}" stroke-width="3.2" stroke-linecap="round"/>
</svg>`;

const icon = ({ size, radius, scale }) => `
<div style="width:${size}px;height:${size}px;background:${C.ink};border-radius:${radius}px;display:grid;place-items:center;overflow:hidden">
  ${nib(C.paper, C.ink, C.blush, Math.round(size * scale))}
</div>`;

const shelf = (w) => {
  const books = [
    [58, 214, C.ink],
    [44, 168, C.sepia],
    [64, 236, C.vandyke],
    [50, 190, C.wash, true],
    [56, 224, C.sepia],
    [46, 176, C.ink],
  ];
  const spines = books
    .map(
      ([bw, bh, bg, edge]) =>
        `<div style="width:${bw}px;height:${bh}px;background:${bg};border-radius:5px 5px 0 0;position:relative;${edge ? `box-shadow:inset 0 0 0 2px ${C.line};` : ""}">
          <i style="position:absolute;left:0;right:0;top:22%;height:3px;background:${C.paper};opacity:.55"></i>
          <i style="position:absolute;left:0;right:0;bottom:18%;height:3px;background:${C.paper};opacity:.55"></i>
        </div>`,
    )
    .join("");
  return `<div style="display:flex;align-items:flex-end;gap:8px;width:${w}px;justify-content:flex-end">${spines}</div>`;
};

const og = ({ w, h }) => {
  const square = w === h;
  return `
<div style="width:${w}px;height:${h}px;background:${C.paper};position:relative;font-family:Figtree;color:${C.sepia};overflow:hidden">
  <div style="position:absolute;left:${square ? 100 : 96}px;top:${square ? 190 : 92}px;right:96px">
    ${nib(C.ink, C.paper, C.blush, square ? 150 : 104)}
    <div style="font-family:Fraunces;font-style:italic;font-weight:600;font-size:${square ? 150 : 112}px;line-height:1.02;color:${C.ink};margin-top:${square ? 28 : 18}px;letter-spacing:-0.02em">Pen to Paper</div>
    <div style="font-size:${square ? 46 : 34}px;line-height:1.35;margin-top:${square ? 28 : 18}px;max-width:${square ? 900 : 640}px;color:${C.sepia}">A private writing studio and a little library of novels and poems.</div>
  </div>
  <div style="position:absolute;right:${square ? 100 : 80}px;bottom:${square ? 150 : 96}px">${shelf(square ? 420 : 400)}</div>
  <div style="position:absolute;left:0;right:0;bottom:${square ? 138 : 84}px;height:14px;background:${C.line}"></div>
  <div style="position:absolute;left:0;right:0;bottom:${square ? 120 : 66}px;height:18px;background:${C.wash}"></div>
</div>`;
};

const jobs = [
  { file: "og-default.png", w: 1200, h: 630, html: og({ w: 1200, h: 630 }) },
  { file: "og-square.png", w: 1200, h: 1200, html: og({ w: 1200, h: 1200 }) },
  {
    file: "favicon-32.png",
    w: 32,
    h: 32,
    transparent: true,
    html: icon({ size: 32, radius: 7, scale: 0.9 }),
  },
  {
    file: "apple-touch-icon.png",
    w: 180,
    h: 180,
    html: icon({ size: 180, radius: 0, scale: 0.84 }),
  },
  {
    file: "icon-192.png",
    w: 192,
    h: 192,
    transparent: true,
    html: icon({ size: 192, radius: 40, scale: 0.9 }),
  },
  {
    file: "icon-512.png",
    w: 512,
    h: 512,
    transparent: true,
    html: icon({ size: 512, radius: 108, scale: 0.9 }),
  },
  {
    file: "icon-maskable-192.png",
    w: 192,
    h: 192,
    html: icon({ size: 192, radius: 0, scale: 0.62 }),
  },
  {
    file: "icon-maskable-512.png",
    w: 512,
    h: 512,
    html: icon({ size: 512, radius: 0, scale: 0.62 }),
  },
];

const exe = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find(existsSync);
if (!exe) throw new Error("Install Chrome or Edge to build the brand images.");

const browser = await chromium.launch({ executablePath: exe, headless: true });
for (const job of jobs) {
  const page = await browser.newPage({
    viewport: { width: job.w, height: job.h },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<!doctype html><style>${fonts}html,body{margin:0;background:${job.transparent ? "transparent" : C.paper}}</style>${job.html}`,
  );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(out, job.file), omitBackground: Boolean(job.transparent) });
  await page.close();
  console.log(job.file, Math.round(statSync(join(out, job.file)).size / 1024) + " KB");
}
await browser.close();

// The standalone mark, for docs and anywhere an image file is needed.
writeFileSync(join(out, "logo-mark.svg"), nib(C.ink, C.paper, C.blush, 64).trim() + "\n");
