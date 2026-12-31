import { z, type OpenAPIHono } from "@hono/zod-openapi";
import { and, asc, eq, getTableColumns, isNotNull, isNull, sql } from "drizzle-orm";
import { books, revisions, sections, type Database } from "@ptp/db";
import { BOOK_STATUSES, SECTION_KINDS, SECTION_STATUSES, VISIBILITIES } from "@ptp/shared";
import { uniqueSlug, wordCount } from "../util";
import { endpoint, HttpError, idParam, Row } from "./common";
import { coverStyle } from "./looks";

const text = (max: number) => z.string().trim().max(max);
const bookFields = {
  title: text(200).min(1),
  subtitle: text(200).nullable(),
  logline: text(500).nullable(),
  blurb: text(5000).nullable(),
  genre: text(60).nullable(),
  tags: z.array(text(40)).max(30),
  coverStyle: coverStyle.nullable(),
  status: z.enum(BOOK_STATUSES),
  visibility: z.enum(VISIBILITIES),
  shelfPosition: z.number().int().min(0),
  slug: text(80).min(1),
  /** In the currency's smallest unit. Uganda shillings have none, so UGX 2,000 is 2000. Null is free. */
  priceCents: z.number().int().min(500).max(5_000_000).nullable(),
  currency: z.enum(["UGX"]).nullable(),
};
const bookCreate = z.object({ title: bookFields.title }).extend({
  subtitle: bookFields.subtitle.optional(),
  logline: bookFields.logline.optional(),
  blurb: bookFields.blurb.optional(),
  genre: bookFields.genre.optional(),
  tags: bookFields.tags.optional(),
});
const bookPatch = z.object(bookFields).partial();

const sectionCreate = z.object({
  kind: z.enum(SECTION_KINDS).optional(),
  title: text(200).optional(),
  synopsis: text(2000).optional(),
});
const sectionPatch = z.object({
  version: z.number().int().min(1).describe("The version you last read. A mismatch returns 409."),
  title: text(200).optional(),
  synopsis: text(2000).optional(),
  content: z.unknown().optional().describe("Editor document (JSON)."),
  contentText: z.string().max(2_000_000).optional().describe("Plain text of the same content."),
  status: z.enum(SECTION_STATUSES).optional(),
  isFreePreview: z.boolean().optional(),
  kind: z.enum(SECTION_KINDS).optional(),
});
const sectionOrder = z.object({ ids: z.array(z.uuid()).min(1).max(500) });

/** Every Nth saved version is kept as a revision, so an old draft can be brought back. */
const REVISION_EVERY = 20;

export async function ownedBook(db: Database, authorId: string, id: string, deleted = false) {
  const [book] = await db
    .select()
    .from(books)
    .where(
      and(
        eq(books.id, id),
        eq(books.authorId, authorId),
        deleted ? isNotNull(books.deletedAt) : isNull(books.deletedAt),
      ),
    );
  if (!book) throw new HttpError(404, "Book not found");
  return book;
}

async function ownedSection(db: Database, authorId: string, id: string, deleted = false) {
  const [row] = await db
    .select({ section: sections })
    .from(sections)
    .innerJoin(books, eq(books.id, sections.bookId))
    .where(
      and(
        eq(sections.id, id),
        eq(books.authorId, authorId),
        deleted ? isNotNull(sections.deletedAt) : isNull(sections.deletedAt),
      ),
    );
  if (!row) throw new HttpError(404, "Chapter not found");
  return row.section;
}

/** Chapters are numbered by position; the prologue, interludes and epilogue are not. */
async function renumber(db: Database, bookId: string) {
  const rows = await db
    .select({ id: sections.id, kind: sections.kind })
    .from(sections)
    .where(and(eq(sections.bookId, bookId), isNull(sections.deletedAt)))
    .orderBy(asc(sections.position), asc(sections.createdAt));
  let n = 0;
  for (const r of rows) {
    const number = r.kind === "chapter" ? ++n : null;
    await db.update(sections).set({ number }).where(eq(sections.id, r.id));
  }
}

async function refreshBookCount(db: Database, bookId: string) {
  await db
    .update(books)
    .set({
      wordCount: sql`(select coalesce(sum(word_count), 0)::int from sections where book_id = ${bookId} and deleted_at is null)`,
      updatedAt: new Date(),
    })
    .where(eq(books.id, bookId));
}

async function addSection(
  db: Database,
  bookId: string,
  kind: (typeof SECTION_KINDS)[number],
  fields: { title?: string; synopsis?: string } = {},
) {
  const [{ next } = { next: 0 }] = await db
    .select({ next: sql<number>`coalesce(max(${sections.position}), -1) + 1` })
    .from(sections)
    .where(eq(sections.bookId, bookId));
  const [created] = await db
    .insert(sections)
    .values({ bookId, kind, position: next, ...fields })
    .returning();
  await renumber(db, bookId);
  const [fresh] = await db.select().from(sections).where(eq(sections.id, created!.id));
  return fresh!;
}

export function registerLibrary(app: OpenAPIHono, db: Database) {
  const me = (c: unknown) => (c as { get: (k: string) => string }).get("authorId");

  endpoint(app, {
    method: "get",
    path: "/studio/books",
    summary: "List books",
    description: "The author's books in shelf order. Deleted books are in the trash instead.",
    tag: "Studio",
    secured: true,
    query: z.object({ status: z.enum(BOOK_STATUSES).optional() }),
    handler: async ({ c, query }) =>
      db
        .select({
          ...getTableColumns(books),
          chapterCount: sql<number>`(select count(*)::int from sections s where s.book_id = "books"."id" and s.deleted_at is null and s.kind = 'chapter')`,
        })
        .from(books)
        .where(
          and(
            eq(books.authorId, me(c)),
            isNull(books.deletedAt),
            query.status ? eq(books.status, query.status) : undefined,
          ),
        )
        .orderBy(asc(books.shelfPosition), asc(books.createdAt)),
  });

  endpoint(app, {
    method: "post",
    path: "/studio/books",
    summary: "Start a new book",
    tag: "Studio",
    secured: true,
    status: 201,
    body: bookCreate,
    handler: async ({ c, body }) => {
      const slug = await uniqueSlug(db, books, books.slug, body.title);
      const [book] = await db
        .insert(books)
        .values({ ...body, tags: body.tags ?? [], authorId: me(c), slug })
        .returning();
      return book;
    },
  });

  endpoint(app, {
    method: "get",
    path: "/studio/books/:id",
    summary: "Open a book with its chapters",
    description: "Chapters come without their text; fetch a chapter to read or edit it.",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      const book = await ownedBook(db, me(c), params.id);
      const list = await db
        .select({
          id: sections.id,
          kind: sections.kind,
          number: sections.number,
          position: sections.position,
          title: sections.title,
          synopsis: sections.synopsis,
          wordCount: sections.wordCount,
          status: sections.status,
          version: sections.version,
          isFreePreview: sections.isFreePreview,
          updatedAt: sections.updatedAt,
        })
        .from(sections)
        .where(and(eq(sections.bookId, book.id), isNull(sections.deletedAt)))
        .orderBy(asc(sections.position));
      return { ...book, sections: list };
    },
  });

  endpoint(app, {
    method: "patch",
    path: "/studio/books/:id",
    summary: "Change a book's details",
    tag: "Studio",
    secured: true,
    params: idParam,
    body: bookPatch,
    handler: async ({ c, params, body }) => {
      const book = await ownedBook(db, me(c), params.id);
      const set: Record<string, unknown> = { ...body, updatedAt: new Date() };
      if (body.slug && body.slug !== book.slug) {
        const clash = await db
          .select({ id: books.id })
          .from(books)
          .where(eq(books.slug, body.slug));
        if (clash.length) throw new HttpError(409, "That web address is already used");
      }
      if (body.status === "published" && !book.publishedAt) set.publishedAt = new Date();
      const [updated] = await db.update(books).set(set).where(eq(books.id, book.id)).returning();
      return updated;
    },
  });

  endpoint(app, {
    method: "delete",
    path: "/studio/books/:id",
    summary: "Move a book to the trash",
    description: "Soft delete. It can be restored for 30 days.",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      const book = await ownedBook(db, me(c), params.id);
      await db.update(books).set({ deletedAt: new Date() }).where(eq(books.id, book.id));
      return { ok: true };
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/books/:id/restore",
    summary: "Restore a book from the trash",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      await ownedBook(db, me(c), params.id, true);
      const [book] = await db
        .update(books)
        .set({ deletedAt: null })
        .where(eq(books.id, params.id))
        .returning();
      return book;
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/books/:id/sections",
    summary: "Add a chapter, prologue, interlude or epilogue",
    tag: "Studio",
    secured: true,
    status: 201,
    params: idParam,
    body: sectionCreate,
    handler: async ({ c, params, body }) => {
      await ownedBook(db, me(c), params.id);
      return addSection(db, params.id, body.kind ?? "chapter", {
        title: body.title,
        synopsis: body.synopsis,
      });
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/books/:id/sections/order",
    summary: "Reorder chapters",
    description: "Send every chapter id in the new order. Chapter numbers update by themselves.",
    tag: "Studio",
    secured: true,
    params: idParam,
    body: sectionOrder,
    handler: async ({ c, params, body }) => {
      await ownedBook(db, me(c), params.id);
      const mine = await db
        .select({ id: sections.id })
        .from(sections)
        .where(and(eq(sections.bookId, params.id), isNull(sections.deletedAt)));
      const known = new Set(mine.map((s) => s.id));
      if (body.ids.length !== known.size || body.ids.some((x) => !known.has(x))) {
        throw new HttpError(400, "ids must list every chapter of this book exactly once");
      }
      for (const [position, id] of body.ids.entries()) {
        await db.update(sections).set({ position }).where(eq(sections.id, id));
      }
      await renumber(db, params.id);
      return { ok: true };
    },
  });

  endpoint(app, {
    method: "get",
    path: "/studio/sections/:id",
    summary: "Open a chapter to write",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => ownedSection(db, me(c), params.id),
  });

  endpoint(app, {
    method: "patch",
    path: "/studio/sections/:id",
    summary: "Save a chapter",
    description:
      "Send the `version` you last read. If the chapter changed elsewhere in the meantime the answer is 409 with the current copy, and nothing is overwritten.",
    tag: "Studio",
    secured: true,
    params: idParam,
    body: sectionPatch,
    handler: async ({ c, params, body }) => {
      const before = await ownedSection(db, me(c), params.id);
      const { version, contentText, ...rest } = body;
      const set: Record<string, unknown> = { ...rest, updatedAt: new Date() };
      if (contentText !== undefined) {
        set.contentText = contentText;
        set.wordCount = wordCount(contentText);
      }
      if (body.status === "published" && !before.publishedAt) set.publishedAt = new Date();
      const [updated] = await db
        .update(sections)
        .set({ ...set, version: sql`${sections.version} + 1` })
        .where(and(eq(sections.id, before.id), eq(sections.version, version)))
        .returning();
      if (!updated) {
        const [current] = await db.select().from(sections).where(eq(sections.id, before.id));
        throw new HttpError(
          409,
          "This chapter was changed somewhere else. Nothing was overwritten.",
          {
            current,
          },
        );
      }
      if (updated.version % REVISION_EVERY === 0) {
        await db.insert(revisions).values({
          targetType: "section",
          targetId: updated.id,
          version: updated.version,
          title: updated.title,
          content: updated.content,
          contentText: updated.contentText,
        });
      }
      if (contentText !== undefined) await refreshBookCount(db, updated.bookId);
      if (body.kind) await renumber(db, updated.bookId);
      return updated;
    },
  });

  endpoint(app, {
    method: "delete",
    path: "/studio/sections/:id",
    summary: "Move a chapter to the trash",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      const s = await ownedSection(db, me(c), params.id);
      await db.update(sections).set({ deletedAt: new Date() }).where(eq(sections.id, s.id));
      await renumber(db, s.bookId);
      await refreshBookCount(db, s.bookId);
      return { ok: true };
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/sections/:id/restore",
    summary: "Restore a chapter from the trash",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      const s = await ownedSection(db, me(c), params.id, true);
      await db.update(sections).set({ deletedAt: null }).where(eq(sections.id, s.id));
      await renumber(db, s.bookId);
      await refreshBookCount(db, s.bookId);
      const [fresh] = await db.select().from(sections).where(eq(sections.id, s.id));
      return fresh;
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/sections/:id/finish",
    summary: "Finish a chapter",
    description:
      "Keeps a copy of the chapter, marks it finished, and opens the next chapter (or returns the one that already follows). All or nothing.",
    tag: "Studio",
    secured: true,
    params: idParam,
    ok: Row,
    handler: async ({ c, params }) => {
      const s = await ownedSection(db, me(c), params.id);
      return db.transaction(async (tx) => {
        const tdb = tx as unknown as Database;
        const [finished] = await tx
          .update(sections)
          .set({
            status: "finished",
            finishedAt: new Date(),
            updatedAt: new Date(),
            version: sql`${sections.version} + 1`,
          })
          .where(eq(sections.id, s.id))
          .returning();
        await tx.insert(revisions).values({
          targetType: "section",
          targetId: s.id,
          version: finished!.version,
          title: finished!.title,
          content: finished!.content,
          contentText: finished!.contentText,
          reason: "finished",
        });
        let next = null;
        if (s.kind !== "epilogue") {
          const [after] = await tx
            .select()
            .from(sections)
            .where(
              and(
                eq(sections.bookId, s.bookId),
                isNull(sections.deletedAt),
                sql`${sections.position} > ${s.position}`,
              ),
            )
            .orderBy(asc(sections.position))
            .limit(1);
          next = after ?? (await addSection(tdb, s.bookId, "chapter"));
        }
        return { finished, next };
      });
    },
  });
}
