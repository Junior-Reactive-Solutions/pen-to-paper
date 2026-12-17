import { z, type OpenAPIHono } from "@hono/zod-openapi";
import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { books, ideas, poems, revisions, type Database } from "@ptp/db";
import { POEM_GENRES, SECTION_STATUSES, VISIBILITIES } from "@ptp/shared";
import { uniqueSlug } from "../util";
import { endpoint, HttpError, idParam, Row } from "./common";

const text = (max: number) => z.string().trim().max(max);
const REVISION_EVERY = 20;
const me = (c: unknown) => (c as { get: (k: string) => string }).get("authorId");

const poemCreate = z.object({
  title: text(200).optional(),
  genre: z.enum(POEM_GENRES).optional(),
  content: z.unknown().optional(),
  contentText: z.string().max(200_000).optional(),
  aesthetic: z.record(z.string(), z.unknown()).optional(),
});
const poemPatch = z.object({
  version: z.number().int().min(1).describe("The version you last read. A mismatch returns 409."),
  title: text(200).optional(),
  genre: z.enum(POEM_GENRES).optional(),
  content: z.unknown().optional(),
  contentText: z.string().max(200_000).optional(),
  aesthetic: z.record(z.string(), z.unknown()).nullable().optional(),
  status: z.enum(SECTION_STATUSES).optional(),
  visibility: z.enum(VISIBILITIES).optional(),
  isFavourite: z.boolean().optional(),
});

const ideaCreate = z.object({
  title: text(200).optional(),
  body: z.unknown().optional().describe("Free-form JSON. By convention { text: string }."),
  tags: z.array(text(40)).max(30).optional(),
  ribbon: text(30).nullable().optional(),
  bookId: z.uuid().nullable().optional(),
  poemId: z.uuid().nullable().optional(),
});
const ideaPatch = ideaCreate.extend({
  isFavourite: z.boolean().optional(),
  position: z.number().int().min(0).optional(),
});
const promoteBody = z.object({ to: z.enum(["book", "poem"]) });

async function ownedPoem(db: Database, authorId: string, id: string, deleted = false) {
  const [poem] = await db
    .select()
    .from(poems)
    .where(
      and(
        eq(poems.id, id),
        eq(poems.authorId, authorId),
        deleted ? isNotNull(poems.deletedAt) : isNull(poems.deletedAt),
      ),
    );
  if (!poem) throw new HttpError(404, "Poem not found");
  return poem;
}

async function ownedIdea(db: Database, authorId: string, id: string, deleted = false) {
  const [idea] = await db
    .select()
    .from(ideas)
    .where(
      and(
        eq(ideas.id, id),
        eq(ideas.authorId, authorId),
        deleted ? isNotNull(ideas.deletedAt) : isNull(ideas.deletedAt),
      ),
    );
  if (!idea) throw new HttpError(404, "Idea not found");
  return idea;
}

export function registerWriting(app: OpenAPIHono, db: Database) {
  endpoint(app, {
    method: "get",
    path: "/studio/poems",
    summary: "List poems",
    tag: "Studio",
    secured: true,
    query: z.object({ genre: z.enum(POEM_GENRES).optional() }),
    handler: async ({ c, query }) =>
      db
        .select()
        .from(poems)
        .where(
          and(
            eq(poems.authorId, me(c)),
            isNull(poems.deletedAt),
            query.genre ? eq(poems.genre, query.genre) : undefined,
          ),
        )
        .orderBy(desc(poems.updatedAt)),
  });

  endpoint(app, {
    method: "post",
    path: "/studio/poems",
    summary: "Start a poem",
    tag: "Studio",
    secured: true,
    status: 201,
    body: poemCreate,
    handler: async ({ c, body }) => {
      const slug = await uniqueSlug(db, poems, poems.slug, body.title || "poem");
      const [poem] = await db
        .insert(poems)
        .values({ ...body, authorId: me(c), slug })
        .returning();
      return poem;
    },
  });

  endpoint(app, {
    method: "get",
    path: "/studio/poems/:id",
    summary: "Open a poem",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => ownedPoem(db, me(c), params.id),
  });

  endpoint(app, {
    method: "patch",
    path: "/studio/poems/:id",
    summary: "Save a poem",
    description:
      "Send the `version` you last read. If the poem changed elsewhere the answer is 409 with the current copy, and nothing is overwritten.",
    tag: "Studio",
    secured: true,
    params: idParam,
    body: poemPatch,
    handler: async ({ c, params, body }) => {
      const before = await ownedPoem(db, me(c), params.id);
      const { version, ...rest } = body;
      const set: Record<string, unknown> = { ...rest, updatedAt: new Date() };
      if (body.status === "published" && !before.publishedAt) set.publishedAt = new Date();
      const [updated] = await db
        .update(poems)
        .set({ ...set, version: sql`${poems.version} + 1` })
        .where(and(eq(poems.id, before.id), eq(poems.version, version)))
        .returning();
      if (!updated) {
        const [current] = await db.select().from(poems).where(eq(poems.id, before.id));
        throw new HttpError(409, "This poem was changed somewhere else. Nothing was overwritten.", {
          current,
        });
      }
      if (updated.version % REVISION_EVERY === 0) {
        await db.insert(revisions).values({
          targetType: "poem",
          targetId: updated.id,
          version: updated.version,
          title: updated.title,
          content: updated.content,
          contentText: updated.contentText,
        });
      }
      return updated;
    },
  });

  endpoint(app, {
    method: "delete",
    path: "/studio/poems/:id",
    summary: "Move a poem to the trash",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      const p = await ownedPoem(db, me(c), params.id);
      await db.update(poems).set({ deletedAt: new Date() }).where(eq(poems.id, p.id));
      return { ok: true };
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/poems/:id/restore",
    summary: "Restore a poem from the trash",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      await ownedPoem(db, me(c), params.id, true);
      const [p] = await db
        .update(poems)
        .set({ deletedAt: null })
        .where(eq(poems.id, params.id))
        .returning();
      return p;
    },
  });

  endpoint(app, {
    method: "get",
    path: "/studio/ideas",
    summary: "List ideas in the Creative Box",
    tag: "Studio",
    secured: true,
    handler: async ({ c }) =>
      db
        .select()
        .from(ideas)
        .where(and(eq(ideas.authorId, me(c)), isNull(ideas.deletedAt)))
        .orderBy(asc(ideas.position), desc(ideas.createdAt)),
  });

  endpoint(app, {
    method: "post",
    path: "/studio/ideas",
    summary: "Capture an idea",
    tag: "Studio",
    secured: true,
    status: 201,
    body: ideaCreate,
    handler: async ({ c, body }) => {
      const [idea] = await db
        .insert(ideas)
        .values({ ...body, tags: body.tags ?? [], authorId: me(c) })
        .returning();
      return idea;
    },
  });

  endpoint(app, {
    method: "patch",
    path: "/studio/ideas/:id",
    summary: "Change an idea",
    tag: "Studio",
    secured: true,
    params: idParam,
    body: ideaPatch,
    handler: async ({ c, params, body }) => {
      await ownedIdea(db, me(c), params.id);
      const [idea] = await db
        .update(ideas)
        .set({ ...body, updatedAt: new Date() })
        .where(eq(ideas.id, params.id))
        .returning();
      return idea;
    },
  });

  endpoint(app, {
    method: "delete",
    path: "/studio/ideas/:id",
    summary: "Move an idea to the trash",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      await ownedIdea(db, me(c), params.id);
      await db.update(ideas).set({ deletedAt: new Date() }).where(eq(ideas.id, params.id));
      return { ok: true };
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/ideas/:id/restore",
    summary: "Restore an idea from the trash",
    tag: "Studio",
    secured: true,
    params: idParam,
    handler: async ({ c, params }) => {
      await ownedIdea(db, me(c), params.id, true);
      const [idea] = await db
        .update(ideas)
        .set({ deletedAt: null })
        .where(eq(ideas.id, params.id))
        .returning();
      return idea;
    },
  });

  endpoint(app, {
    method: "post",
    path: "/studio/ideas/:id/promote",
    summary: "Turn an idea into a book or a poem",
    description: "Creates the book or draft poem and links the idea to it. All or nothing.",
    tag: "Studio",
    secured: true,
    status: 201,
    params: idParam,
    body: promoteBody,
    ok: Row,
    handler: async ({ c, params, body }) => {
      const idea = await ownedIdea(db, me(c), params.id);
      const noteText =
        idea.body && typeof idea.body === "object" && "text" in idea.body
          ? String((idea.body as { text: unknown }).text)
          : "";
      const title = idea.title.trim();
      return db.transaction(async (tx) => {
        const tdb = tx as unknown as Database;
        if (body.to === "book") {
          const slug = await uniqueSlug(tdb, books, books.slug, title || "untitled");
          const [book] = await tx
            .insert(books)
            .values({ authorId: me(c), title: title || "Untitled", slug, blurb: noteText || null })
            .returning();
          await tx.update(ideas).set({ bookId: book!.id }).where(eq(ideas.id, idea.id));
          return { book };
        }
        const slug = await uniqueSlug(tdb, poems, poems.slug, title || "poem");
        const [poem] = await tx
          .insert(poems)
          .values({
            authorId: me(c),
            title,
            slug,
            content: idea.body,
            contentText: noteText,
          })
          .returning();
        await tx.update(ideas).set({ poemId: poem!.id }).where(eq(ideas.id, idea.id));
        return { poem };
      });
    },
  });
}
