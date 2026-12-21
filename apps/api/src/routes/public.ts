import { createHash, randomUUID } from "node:crypto";
import { z, type OpenAPIHono } from "@hono/zod-openapi";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { getCookie, setCookie } from "hono/cookie";
import { books, likes, poems, sections, user, type Database } from "@ptp/db";
import { POEM_GENRES } from "@ptp/shared";
import type { Auth } from "../auth";
import { ownsBook, sessionUser } from "./account";
import { endpoint, HttpError } from "./common";
import { searchWorks } from "./search";

const DEVICE_COOKIE = "ptp_device";
const isLiveBook = and(
  isNull(books.deletedAt),
  eq(books.visibility, "public"),
  eq(books.status, "published"),
);
const isLivePoem = and(
  isNull(poems.deletedAt),
  eq(poems.visibility, "public"),
  eq(poems.status, "published"),
);

/** A small per-process limiter. Good enough to blunt a runaway script; real limits come at the edge. */
const hits = new Map<string, number[]>();
export function limit(key: string, max: number, windowMs = 60_000) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, "Slow down a little and try again.");
  recent.push(now);
  hits.set(key, recent);
}

const likeParams = z.object({ type: z.enum(["book", "poem"]), id: z.uuid() });

export function registerPublic(
  app: OpenAPIHono,
  {
    db,
    deviceSecret,
    secureCookies,
    auth = null,
    billingOn = false,
  }: {
    db: Database;
    deviceSecret: string;
    secureCookies: boolean;
    auth?: Auth | null;
    /** When payments are open, priced books lock every chapter that is not a free preview. */
    billingOn?: boolean;
  },
) {
  const priced = (price: number | null) => billingOn && Boolean(price);
  const likeCount = (type: "book" | "poem", target: typeof books.id | typeof poems.id) =>
    sql<number>`(select count(*)::int from ${likes} where ${likes.targetType} = ${type} and ${likes.targetId} = ${target})`;

  endpoint(app, {
    method: "get",
    path: "/public/books",
    summary: "Published novels",
    description: "Newest first. Only published, public novels appear.",
    tag: "Reading Room",
    handler: async () =>
      (
        await db
          .select({
            id: books.id,
            title: books.title,
            subtitle: books.subtitle,
            slug: books.slug,
            logline: books.logline,
            genre: books.genre,
            tags: books.tags,
            coverStyle: books.coverStyle,
            wordCount: books.wordCount,
            publishedAt: books.publishedAt,
            priceCents: books.priceCents,
            currency: books.currency,
            likes: likeCount("book", books.id),
          })
          .from(books)
          .where(isLiveBook)
          .orderBy(desc(books.publishedAt))
      ).map((b) => ({
        ...b,
        priceCents: priced(b.priceCents) ? b.priceCents : null,
        currency: priced(b.priceCents) ? b.currency : null,
      })),
  });

  endpoint(app, {
    method: "get",
    path: "/public/books/:slug",
    summary: "A published novel and its published chapters",
    tag: "Reading Room",
    params: z.object({ slug: z.string().min(1).max(80) }),
    handler: async ({ c, params }) => {
      const [book] = await db
        .select({
          id: books.id,
          title: books.title,
          subtitle: books.subtitle,
          slug: books.slug,
          logline: books.logline,
          blurb: books.blurb,
          genre: books.genre,
          tags: books.tags,
          coverStyle: books.coverStyle,
          wordCount: books.wordCount,
          publishedAt: books.publishedAt,
          priceCents: books.priceCents,
          currency: books.currency,
          likes: likeCount("book", books.id),
          author: user.name,
        })
        .from(books)
        .innerJoin(user, eq(user.id, books.authorId))
        .where(and(isLiveBook, eq(books.slug, params.slug)));
      if (!book) throw new HttpError(404, "Book not found");
      const paid = priced(book.priceCents);
      const owned = paid ? await ownsBook(db, await sessionUser(auth, c), book.id) : true;
      const rows = await db
        .select({
          id: sections.id,
          kind: sections.kind,
          number: sections.number,
          title: sections.title,
          wordCount: sections.wordCount,
          isFreePreview: sections.isFreePreview,
        })
        .from(sections)
        .where(
          and(
            eq(sections.bookId, book.id),
            isNull(sections.deletedAt),
            eq(sections.status, "published"),
          ),
        )
        .orderBy(asc(sections.position));
      const chapters = rows.map(({ isFreePreview, ...s }) => ({
        ...s,
        locked: paid && !owned && !isFreePreview,
      }));
      return {
        ...book,
        priceCents: paid ? book.priceCents : null,
        currency: paid ? book.currency : null,
        owned,
        chapters,
      };
    },
  });

  endpoint(app, {
    method: "get",
    path: "/public/books/:slug/chapters/:chapterId",
    summary: "Read a published chapter",
    tag: "Reading Room",
    params: z.object({ slug: z.string().min(1).max(80), chapterId: z.uuid() }),
    handler: async ({ c, params }) => {
      const [book] = await db
        .select({ id: books.id, price: books.priceCents, currency: books.currency })
        .from(books)
        .where(and(isLiveBook, eq(books.slug, params.slug)));
      if (!book) throw new HttpError(404, "Chapter not found");
      const list = await db
        .select({
          id: sections.id,
          kind: sections.kind,
          number: sections.number,
          title: sections.title,
          content: sections.content,
          contentText: sections.contentText,
          wordCount: sections.wordCount,
          isFreePreview: sections.isFreePreview,
        })
        .from(sections)
        .where(
          and(
            eq(sections.bookId, book.id),
            isNull(sections.deletedAt),
            eq(sections.status, "published"),
          ),
        )
        .orderBy(asc(sections.position));
      const index = list.findIndex((s) => s.id === params.chapterId);
      if (index === -1) throw new HttpError(404, "Chapter not found");
      const { isFreePreview, ...chapter } = list[index]!;
      if (
        priced(book.price) &&
        !isFreePreview &&
        !(await ownsBook(db, await sessionUser(auth, c), book.id))
      )
        throw new HttpError(402, "This chapter is part of the full book.", {
          bookId: book.id,
          priceCents: book.price,
          currency: book.currency ?? "UGX",
        });
      return {
        ...chapter,
        previousId: list[index - 1]?.id ?? null,
        nextId: list[index + 1]?.id ?? null,
      };
    },
  });

  endpoint(app, {
    method: "get",
    path: "/public/poems",
    summary: "Published poems",
    tag: "Reading Room",
    query: z.object({ genre: z.enum(POEM_GENRES).optional() }),
    handler: async ({ query }) =>
      db
        .select({
          id: poems.id,
          title: poems.title,
          slug: poems.slug,
          genre: poems.genre,
          aesthetic: poems.aesthetic,
          /** Enough for a postcard; the poem's own page has the rest. */
          contentText: sql<string>`left(${poems.contentText}, 400)`,
          publishedAt: poems.publishedAt,
          likes: likeCount("poem", poems.id),
        })
        .from(poems)
        .where(and(isLivePoem, query.genre ? eq(poems.genre, query.genre) : undefined))
        .orderBy(desc(poems.publishedAt)),
  });

  endpoint(app, {
    method: "get",
    path: "/public/poems/:slug",
    summary: "A published poem",
    tag: "Reading Room",
    params: z.object({ slug: z.string().min(1).max(80) }),
    handler: async ({ params }) => {
      const [poem] = await db
        .select({
          id: poems.id,
          title: poems.title,
          slug: poems.slug,
          genre: poems.genre,
          content: poems.content,
          contentText: poems.contentText,
          aesthetic: poems.aesthetic,
          publishedAt: poems.publishedAt,
          likes: likeCount("poem", poems.id),
          author: user.name,
        })
        .from(poems)
        .innerJoin(user, eq(user.id, poems.authorId))
        .where(and(isLivePoem, eq(poems.slug, params.slug)));
      if (!poem) throw new HttpError(404, "Poem not found");
      return poem;
    },
  });

  endpoint(app, {
    method: "get",
    path: "/public/search",
    summary: "Search the Reading Room",
    tag: "Reading Room",
    query: z.object({ q: z.string().trim().min(1).max(100) }),
    handler: async ({ c, query }) => {
      limit(`search:${c.req.header("x-forwarded-for") ?? "local"}`, 60);
      return searchWorks(db, query.q, { public: true });
    },
  });

  /** The device id is a random cookie; only a salted hash of it is stored. */
  function deviceHash(c: Parameters<typeof getCookie>[0]) {
    let device = getCookie(c, DEVICE_COOKIE);
    if (!device) {
      device = randomUUID();
      setCookie(c, DEVICE_COOKIE, device, {
        httpOnly: true,
        sameSite: "Lax",
        secure: secureCookies,
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return createHash("sha256").update(`${deviceSecret}:${device}`).digest("hex");
  }

  async function likeState(type: "book" | "poem", id: string, hash: string) {
    const [{ n } = { n: 0 }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(likes)
      .where(and(eq(likes.targetType, type), eq(likes.targetId, id)));
    const mine = await db
      .select({ id: likes.id })
      .from(likes)
      .where(and(eq(likes.targetType, type), eq(likes.targetId, id), eq(likes.deviceHash, hash)));
    return { likes: n, liked: mine.length > 0 };
  }

  async function ensurePublic(type: "book" | "poem", id: string) {
    const rows =
      type === "book"
        ? await db
            .select({ id: books.id })
            .from(books)
            .where(and(isLiveBook, eq(books.id, id)))
        : await db
            .select({ id: poems.id })
            .from(poems)
            .where(and(isLivePoem, eq(poems.id, id)));
    if (!rows.length) throw new HttpError(404, "Not found");
  }

  endpoint(app, {
    method: "get",
    path: "/public/likes/:type/:id",
    summary: "How many hearts, and whether this device gave one",
    tag: "Reading Room",
    params: likeParams,
    handler: async ({ c, params }) => {
      await ensurePublic(params.type, params.id);
      return likeState(params.type, params.id, deviceHash(c));
    },
  });

  endpoint(app, {
    method: "put",
    path: "/public/likes/:type/:id",
    summary: "Give a heart",
    description: "One per device. Doing it twice changes nothing.",
    tag: "Reading Room",
    params: likeParams,
    handler: async ({ c, params }) => {
      limit(`like:${c.req.header("x-forwarded-for") ?? "local"}`, 60);
      await ensurePublic(params.type, params.id);
      const hash = deviceHash(c);
      await db
        .insert(likes)
        .values({ targetType: params.type, targetId: params.id, deviceHash: hash })
        .onConflictDoNothing();
      return likeState(params.type, params.id, hash);
    },
  });

  endpoint(app, {
    method: "delete",
    path: "/public/likes/:type/:id",
    summary: "Take the heart back",
    tag: "Reading Room",
    params: likeParams,
    handler: async ({ c, params }) => {
      limit(`like:${c.req.header("x-forwarded-for") ?? "local"}`, 60);
      await ensurePublic(params.type, params.id);
      const hash = deviceHash(c);
      await db
        .delete(likes)
        .where(
          and(
            eq(likes.targetType, params.type),
            eq(likes.targetId, params.id),
            eq(likes.deviceHash, hash),
          ),
        );
      return likeState(params.type, params.id, hash);
    },
  });
}
