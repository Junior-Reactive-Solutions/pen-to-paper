import { createHash } from "node:crypto";
import { z, type OpenAPIHono } from "@hono/zod-openapi";
import { and, eq, inArray, isNotNull, isNull, lt } from "drizzle-orm";
import { books, ideas, poems, sections, type Database } from "@ptp/db";
import type { Auth } from "../auth";
import { endpoint, HttpError, Row } from "./common";
import { registerLibrary } from "./library";
import { registerPictures } from "./pictures";
import { searchWorks } from "./search";
import { registerWorkspace } from "./workspace";
import { registerWriting } from "./writing";

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

const TRASH_DAYS = 30;
const me = (c: unknown) => (c as { get: (k: string) => string }).get("authorId");

export function registerStudio(
  app: OpenAPIHono,
  {
    db,
    auth,
    cloudinary,
  }: { db: Database; auth: Auth | null; cloudinary: CloudinaryConfig | null },
) {
  // Every /studio route needs the signed-in author.
  app.use("/studio/*", async (c, next) => {
    if (!auth) throw new HttpError(503, "Sign-in is not set up on this server yet.");
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session) throw new HttpError(401, "Please sign in.");
    // Readers have accounts too, but the studio is the author's alone.
    if ((session.user as { role?: string }).role !== "author")
      throw new HttpError(403, "The studio is for the author's account.");
    c.set("authorId" as never, session.user.id as never);
    c.set("authorEmail" as never, session.user.email as never);
    c.set("authorName" as never, session.user.name as never);
    await next();
  });

  endpoint(app, {
    method: "get",
    path: "/studio/me",
    summary: "Who is signed in",
    tag: "Studio",
    secured: true,
    handler: async ({ c }) => ({
      id: me(c),
      email: (c as { get: (k: string) => string }).get("authorEmail"),
      name: (c as { get: (k: string) => string }).get("authorName"),
    }),
  });

  registerLibrary(app, db);
  registerWriting(app, db);
  registerWorkspace(app, db);
  registerPictures(app, db);

  endpoint(app, {
    method: "get",
    path: "/studio/search",
    summary: "Search everything you have written",
    description: "Grouped results: novels, chapters, poems and ideas. Drafts are included.",
    tag: "Studio",
    secured: true,
    query: z.object({ q: z.string().trim().min(1).max(100) }),
    handler: async ({ c, query }) => searchWorks(db, query.q, { authorId: me(c) }),
  });

  endpoint(app, {
    method: "get",
    path: "/studio/trash",
    summary: "What is in the trash",
    description: `Deleted items can be restored for ${TRASH_DAYS} days.`,
    tag: "Studio",
    secured: true,
    handler: async ({ c }) => {
      const authorId = me(c);
      const deletedBooks = await db
        .select()
        .from(books)
        .where(and(eq(books.authorId, authorId), isNotNull(books.deletedAt)));
      const deletedSections = await db
        .select({
          id: sections.id,
          bookId: sections.bookId,
          title: sections.title,
          kind: sections.kind,
          deletedAt: sections.deletedAt,
        })
        .from(sections)
        .innerJoin(books, eq(books.id, sections.bookId))
        .where(
          and(eq(books.authorId, authorId), isNull(books.deletedAt), isNotNull(sections.deletedAt)),
        );
      const deletedPoems = await db
        .select()
        .from(poems)
        .where(and(eq(poems.authorId, authorId), isNotNull(poems.deletedAt)));
      const deletedIdeas = await db
        .select()
        .from(ideas)
        .where(and(eq(ideas.authorId, authorId), isNotNull(ideas.deletedAt)));
      return {
        books: deletedBooks,
        sections: deletedSections,
        poems: deletedPoems,
        ideas: deletedIdeas,
      };
    },
  });

  async function purge(authorId: string, olderThan: Date | null) {
    const when = <T extends { deletedAt: unknown }>(col: T["deletedAt"]) =>
      olderThan ? lt(col as never, olderThan) : isNotNull(col as never);
    const removedBooks = await db
      .delete(books)
      .where(and(eq(books.authorId, authorId), isNotNull(books.deletedAt), when(books.deletedAt)))
      .returning({ id: books.id });
    const mine = db.select({ id: books.id }).from(books).where(eq(books.authorId, authorId));
    const removedSections = await db
      .delete(sections)
      .where(
        and(
          inArray(sections.bookId, mine),
          isNotNull(sections.deletedAt),
          when(sections.deletedAt),
        ),
      )
      .returning({ id: sections.id });
    const removedPoems = await db
      .delete(poems)
      .where(and(eq(poems.authorId, authorId), isNotNull(poems.deletedAt), when(poems.deletedAt)))
      .returning({ id: poems.id });
    const removedIdeas = await db
      .delete(ideas)
      .where(and(eq(ideas.authorId, authorId), isNotNull(ideas.deletedAt), when(ideas.deletedAt)))
      .returning({ id: ideas.id });
    return {
      removed:
        removedBooks.length + removedSections.length + removedPoems.length + removedIdeas.length,
    };
  }

  endpoint(app, {
    method: "post",
    path: "/studio/trash/purge",
    summary: "Permanently remove items trashed more than 30 days ago",
    tag: "Studio",
    secured: true,
    handler: async ({ c }) => purge(me(c), new Date(Date.now() - TRASH_DAYS * 24 * 60 * 60 * 1000)),
  });

  endpoint(app, {
    method: "post",
    path: "/studio/trash/empty",
    summary: "Empty the trash now",
    description: "Permanent. The studio asks for a press-and-hold before calling this.",
    tag: "Studio",
    secured: true,
    handler: async ({ c }) => purge(me(c), null),
  });

  endpoint(app, {
    method: "post",
    path: "/studio/uploads/sign",
    summary: "Get a signed Cloudinary upload for a cover or poem background",
    description:
      "Returns the values the browser needs to upload an image straight to Cloudinary. Answers 503 until Cloudinary is configured.",
    tag: "Studio",
    secured: true,
    ok: Row,
    handler: async () => {
      if (!cloudinary) throw new HttpError(503, "Image uploads are not set up yet.");
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = "pen-to-paper";
      const signature = createHash("sha1")
        .update(`folder=${folder}&timestamp=${timestamp}${cloudinary.apiSecret}`)
        .digest("hex");
      return {
        cloudName: cloudinary.cloudName,
        apiKey: cloudinary.apiKey,
        timestamp,
        folder,
        signature,
      };
    },
  });
}
