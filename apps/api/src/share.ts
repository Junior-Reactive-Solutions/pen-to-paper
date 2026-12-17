import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

export interface ShareMeta {
  title: string;
  description: string;
  url: string;
  image: string;
  imageAlt: string;
  type: "website" | "book" | "article";
  /** schema.org data for search engines, or null. */
  jsonLd: Record<string, unknown> | null;
}

export const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** JSON inside a script tag must not be able to close it. */
const jsonForScript = (o: unknown) =>
  JSON.stringify(o).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

const trim = (s: string, max: number) => {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
};
export const describe = (s: string) => trim(s, 155);

/**
 * Puts a page's own title, description and share card into the app's index.html, replacing the
 * defaults, so crawlers and link previews see the right thing without running any script.
 * Every value is escaped; a title can never add markup.
 */
export function injectMeta(html: string, m: ShareMeta): string {
  const stripped = html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[\s\S]*?\/>/gi, "")
    .replace(/<meta\s+property="og:[^"]*"[\s\S]*?\/>/gi, "")
    .replace(/<meta\s+name="twitter:[^"]*"[\s\S]*?\/>/gi, "")
    .replace(/<link\s+rel="canonical"[\s\S]*?\/>/gi, "");
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${esc(m.url)}" />`,
    `<meta property="og:type" content="${m.type}" />`,
    `<meta property="og:site_name" content="Pen to Paper" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${esc(m.url)}" />`,
    `<meta property="og:image" content="${esc(m.image)}" />`,
    `<meta property="og:image:alt" content="${esc(m.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(m.title)}" />`,
    `<meta name="twitter:description" content="${esc(m.description)}" />`,
    `<meta name="twitter:image" content="${esc(m.image)}" />`,
    m.jsonLd ? `<script type="application/ld+json">${jsonForScript(m.jsonLd)}</script>` : "",
  ]
    .filter(Boolean)
    .join("\n    ");
  return stripped.replace("</head>", `    ${tags}\n  </head>`);
}

export function sitemapXml(site: string, urls: { path: string; lastmod?: Date | null }[]): string {
  const items = urls
    .map(
      (u) =>
        `  <url><loc>${esc(site + u.path)}</loc>${u.lastmod ? `<lastmod>${u.lastmod.toISOString().slice(0, 10)}</lastmod>` : ""}</url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}

/** Finds the built index.html: an explicit path, then the usual build folders. */
export function fileLoader(env: NodeJS.ProcessEnv = process.env): () => Promise<string> {
  const candidates = [
    env.INDEX_HTML_PATH,
    "apps/web/dist/index.html",
    "../web/dist/index.html",
    "dist/index.html",
  ]
    .filter((p): p is string => Boolean(p))
    .map((p) => resolve(process.cwd(), p));
  return async () => {
    for (const path of candidates) {
      try {
        return await readFile(path, "utf8");
      } catch {
        /* try the next place */
      }
    }
    throw new Error("index.html not found");
  };
}

export const DEFAULT_DESCRIPTION =
  "A cosy writing studio and little library of novels and poems. Read finished chapters, browse poetry by mood, and follow stories as they're written.";
export { describe as shortDescription, trim as truncate };

/**
 * The host sends reader pages and the sitemap to the one function; this maps them onto the API's
 * own routes. Anything else is left alone.
 */
export function shareRewrite(url: URL): URL | null {
  const { pathname } = url;
  let to: string | null = null;
  if (pathname === "/read" || pathname.startsWith("/read/"))
    to = `/api/share${pathname.slice("/read".length)}`;
  else if (pathname === "/sitemap.xml") to = "/api/sitemap";
  if (!to) return null;
  const next = new URL(url);
  next.pathname = to;
  return next;
}
