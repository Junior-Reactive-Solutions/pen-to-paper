import { and, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { books, ideas, poems, sections, type Database } from "@ptp/db";
import { likePattern } from "../util";

export type SearchScope = { authorId: string } | { public: true };

const LIMIT = 8;
const fts = (column: SQL | unknown, q: string) =>
  sql`to_tsvector('english', ${column}) @@ plainto_tsquery('english', ${q})`;

/**
 * Searches titles (partial match) and text (full-text) across novels, chapters, poems and ideas.
 * The public scope only ever sees published, public work.
 */
export async function searchWorks(db: Database, q: string, scope: SearchScope) {
  const pat = likePattern(q);
  const isPublic = "public" in scope;

  const bookScope = isPublic
    ? and(eq(books.visibility, "public"), eq(books.status, "published"))
    : eq(books.authorId, scope.authorId);

  const novels = await db
    .select({ id: books.id, title: books.title, slug: books.slug, genre: books.genre })
    .from(books)
    .where(
      and(
        isNull(books.deletedAt),
        bookScope,
        or(
          ilike(books.title, pat),
          fts(sql`coalesce(${books.logline}, '') || ' ' || coalesce(${books.blurb}, '')`, q),
        ),
      ),
    )
    .limit(LIMIT);

  const chapters = await db
    .select({
      id: sections.id,
      title: sections.title,
      number: sections.number,
      bookId: books.id,
      bookTitle: books.title,
      bookSlug: books.slug,
    })
    .from(sections)
    .innerJoin(books, eq(books.id, sections.bookId))
    .where(
      and(
        isNull(sections.deletedAt),
        isNull(books.deletedAt),
        bookScope,
        isPublic ? eq(sections.status, "published") : undefined,
        or(ilike(sections.title, pat), fts(sections.contentText, q)),
      ),
    )
    .limit(LIMIT);

  const poemScope = isPublic
    ? and(eq(poems.visibility, "public"), eq(poems.status, "published"))
    : eq(poems.authorId, scope.authorId);

  const verses = await db
    .select({ id: poems.id, title: poems.title, slug: poems.slug, genre: poems.genre })
    .from(poems)
    .where(
      and(
        isNull(poems.deletedAt),
        poemScope,
        or(ilike(poems.title, pat), fts(poems.contentText, q)),
      ),
    )
    .limit(LIMIT);

  const notes = isPublic
    ? []
    : await db
        .select({ id: ideas.id, title: ideas.title })
        .from(ideas)
        .where(
          and(
            isNull(ideas.deletedAt),
            eq(ideas.authorId, scope.authorId),
            or(ilike(ideas.title, pat), sql`${ideas.tags}::text ilike ${pat}`),
          ),
        )
        .limit(LIMIT);

  return { novels, chapters, poems: verses, ideas: notes };
}
