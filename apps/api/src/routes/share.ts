import type { OpenAPIHono } from "@hono/zod-openapi";
import { and, desc, eq, isNull } from "drizzle-orm";
import { books, poems, type Database } from "@ptp/db";
import { DEFAULT_DESCRIPTION, injectMeta, sitemapXml, truncate, type ShareMeta } from "../share";

const live = {
  book: and(isNull(books.deletedAt), eq(books.visibility, "public"), eq(books.status, "published")),
  poem: and(isNull(poems.deletedAt), eq(poems.visibility, "public"), eq(poems.status, "published")),
};

interface Deps {
  db: Database;
  siteUrl?: string;
  loadIndexHtml: () => Promise<string>;
}

/** Pages the app serves to the public, with their meta filled in on the server. */
export function registerShare(app: OpenAPIHono, { db, siteUrl, loadIndexHtml }: Deps) {
  const origin = (reqUrl: string) => (siteUrl ?? new URL(reqUrl).origin).replace(/\/$/, "");

  async function metaFor(
    path: string,
    site: string,
  ): Promise<{ meta: ShareMeta; status: 200 | 404 }> {
    const fallbackImage = `${site}/og-default.png`;
    const base: ShareMeta = {
      title: "Reading Room | Pen to Paper",
      description: DEFAULT_DESCRIPTION,
      url: `${site}/read`,
      image: fallbackImage,
      imageAlt: "The words Pen to Paper in italic serif beside a nib and a shelf of books.",
      type: "website",
      jsonLd: null,
    };
    const parts = path.split("/").filter(Boolean); // n/<slug>[/<chapter>] or p/<slug>
    if (parts[0] === "n" && parts[1]) {
      const [b] = await db
        .select()
        .from(books)
        .where(and(live.book, eq(books.slug, parts[1])));
      if (!b) return { meta: { ...base, title: "Not found | Pen to Paper" }, status: 404 };
      const cover =
        b.coverStyle && typeof b.coverStyle === "object"
          ? (b.coverStyle as { kind?: string; url?: string })
          : null;
      const own = cover?.url?.startsWith("/api/pictures/");
      const image =
        cover?.kind === "image" && cover.url && (own || cover.url.startsWith("https://"))
          ? (own ? site : "") + cover.url
          : fallbackImage;
      const url = `${site}/read/n/${b.slug}`;
      return {
        status: 200,
        meta: {
          title: `${b.title} | Pen to Paper`,
          description: truncate(b.logline || b.blurb || `${b.title}, a novel in progress.`, 155),
          url,
          image,
          imageAlt: `Cover of ${b.title}`,
          type: "book",
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "Book",
            name: b.title,
            url,
            image,
            genre: b.genre ?? undefined,
            description: b.blurb ?? b.logline ?? undefined,
            datePublished: b.publishedAt?.toISOString(),
          },
        },
      };
    }
    if (parts[0] === "p" && parts[1]) {
      const [p] = await db
        .select()
        .from(poems)
        .where(and(live.poem, eq(poems.slug, parts[1])));
      if (!p) return { meta: { ...base, title: "Not found | Pen to Paper" }, status: 404 };
      const url = `${site}/read/p/${p.slug}`;
      const firstLines = p.contentText
        .split("\n")
        .filter((l) => l.trim())
        .slice(0, 2)
        .join(" / ");
      return {
        status: 200,
        meta: {
          title: `${p.title || "Untitled poem"} | Pen to Paper`,
          description: truncate(firstLines || "A poem.", 155),
          url,
          image: fallbackImage,
          imageAlt: "Pen to Paper, a little library of novels and poems.",
          type: "article",
          jsonLd: {
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: p.title || "Untitled poem",
            url,
            genre: p.genre,
            text: p.contentText.slice(0, 2000),
            datePublished: p.publishedAt?.toISOString(),
          },
        },
      };
    }
    return { meta: base, status: 200 };
  }

  // Vercel rewrites /read/... to here, so the wildcard is the path under /read.
  app.get("/share/*", async (c) => {
    const site = origin(c.req.url);
    const path = new URL(c.req.url).pathname.replace(/^\/api\/share\/?/, "");
    const html = await loadIndexHtml();
    const { meta, status } = await metaFor(path, site);
    c.header("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
    return c.html(injectMeta(html, meta), status);
  });

  app.get("/sitemap", async (c) => {
    const site = origin(c.req.url);
    const [bs, ps] = await Promise.all([
      db
        .select({ slug: books.slug, at: books.updatedAt })
        .from(books)
        .where(live.book)
        .orderBy(desc(books.publishedAt)),
      db
        .select({ slug: poems.slug, at: poems.updatedAt })
        .from(poems)
        .where(live.poem)
        .orderBy(desc(poems.publishedAt)),
    ]);
    c.header("Content-Type", "application/xml; charset=utf-8");
    c.header("Cache-Control", "public, max-age=0, s-maxage=600");
    return c.body(
      sitemapXml(site, [
        { path: "/" },
        { path: "/read" },
        ...bs.map((b) => ({ path: `/read/n/${b.slug}`, lastmod: b.at })),
        ...ps.map((p) => ({ path: `/read/p/${p.slug}`, lastmod: p.at })),
      ]),
    );
  });
}
