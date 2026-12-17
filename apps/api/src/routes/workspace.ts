import { z, type OpenAPIHono } from "@hono/zod-openapi";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { books, notes, revisions, sections, type Database } from "@ptp/db";
import { NOTE_KINDS } from "@ptp/shared";
import { wordCount } from "../util";
import { endpoint, HttpError, idParam } from "./common";
import { ownedBook } from "./library";

const me = (c: unknown) => (c as { get: (k: string) => string }).get("authorId");

/** Notes, the whole manuscript for Preview, and chapter history. */
export function registerWorkspace(app: OpenAPIHono, db: Database) {
  async function ownedSectionRow(authorId: string, id: string) {
    const [row] = await db
      .select({ section: sections })
      .from(sections)
      .innerJoin(books, eq(books.id, sections.bookId))
      .where(and(eq(sections.id, id), eq(books.authorId, authorId), isNull(sections.deletedAt)));
    if (!row) throw new HttpError(404, "Chapter not found");
    return row.section;
  }

  endpoint(app, {
    method: "get",
    path: "/studio/books/:id/notes",
    summary: "Story Notes for a book",
    description: "Always returns all five kinds; ones never written come back empty.",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      await ownedBook(db, me(c), params.id);
      const rows = await db.select().from(notes).where(eq(notes.bookId, params.id));
      return NOTE_KINDS.map((kind) => {
        const row = rows.find((r) => r.kind === kind);
        return { kind, body: row?.body ?? "", updatedAt: row?.updatedAt ?? null };
      });
    },
  });

  endpoint(app, {
    method: "put",
    path: "/studio/books/:id/notes/:kind",
    summary: "Save one Story Note",
    tag: "Studio",
    secured: true,
    params: z.object({ id: z.uuid(), kind: z.enum(NOTE_KINDS) }),
    body: z.object({ body: z.string().max(200_000) }),
    handler: async ({ c, params, body }) => {
      await ownedBook(db, me(c), params.id);
      const [row] = await db
        .insert(notes)
        .values({ bookId: params.id, kind: params.kind, body: body.body })
        .onConflictDoUpdate({
          target: [notes.bookId, notes.kind],
          set: { body: body.body, updatedAt: new Date() },
        })
        .returning();
      return { kind: row!.kind, body: row!.body, updatedAt: row!.updatedAt };
    },
  });

  endpoint(app, {
    method: "get",
    path: "/studio/books/:id/manuscript",
    summary: "The whole book, in order, for Preview",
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
          title: sections.title,
          contentText: sections.contentText,
          wordCount: sections.wordCount,
          status: sections.status,
        })
        .from(sections)
        .where(and(eq(sections.bookId, book.id), isNull(sections.deletedAt)))
        .orderBy(asc(sections.position));
      return { title: book.title, subtitle: book.subtitle, sections: list };
    },
  });

  endpoint(app, {
    method: "get",
    path: "/studio/sections/:id/revisions",
    summary: "Earlier copies of a chapter",
    description: "Kept when a chapter is finished and every 20 saves. Newest first.",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      await ownedSectionRow(me(c), params.id);
      const rows = await db
        .select({
          id: revisions.id,
          version: revisions.version,
          reason: revisions.reason,
          title: revisions.title,
          createdAt: revisions.createdAt,
          words: sql<number>`array_length(regexp_split_to_array(trim(${revisions.contentText}), '\\s+'), 1)`,
        })
        .from(revisions)
        .where(and(eq(revisions.targetType, "section"), eq(revisions.targetId, params.id)))
        .orderBy(desc(revisions.createdAt));
      return rows.map((r) => ({ ...r, words: r.words ?? 0 }));
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/sections/:id/revisions/:revisionId/restore",
    summary: "Bring an earlier copy back",
    description: "The current text is kept as a revision first, so restoring loses nothing.",
    tag: "Studio",
    secured: true,
    params: z.object({ id: z.uuid(), revisionId: z.uuid() }),
    handler: async ({ c, params }) => {
      const section = await ownedSectionRow(me(c), params.id);
      const [rev] = await db
        .select()
        .from(revisions)
        .where(
          and(
            eq(revisions.id, params.revisionId),
            eq(revisions.targetType, "section"),
            eq(revisions.targetId, section.id),
          ),
        );
      if (!rev) throw new HttpError(404, "Revision not found");
      return db.transaction(async (tx) => {
        await tx.insert(revisions).values({
          targetType: "section",
          targetId: section.id,
          version: section.version,
          title: section.title,
          content: section.content,
          contentText: section.contentText,
          reason: "before-restore",
        });
        const [restored] = await tx
          .update(sections)
          .set({
            title: rev.title,
            content: rev.content,
            contentText: rev.contentText,
            wordCount: wordCount(rev.contentText),
            updatedAt: new Date(),
            version: sql`${sections.version} + 1`,
          })
          .where(eq(sections.id, section.id))
          .returning();
        return restored;
      });
    },
  });
}
