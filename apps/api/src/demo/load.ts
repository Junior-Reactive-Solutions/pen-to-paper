import { and, arrayContains, eq, inArray } from "drizzle-orm";
import { books, poems, sections, user, type Database } from "@ptp/db";
import { wordCount } from "../util";
import { NOVELS_A } from "./novels-a";
import { NOVELS_B } from "./novels-b";
import { POEMS } from "./poems";

export const DEMO_TAG = "example";
export const DEMO_NOVELS = [...NOVELS_A, ...NOVELS_B];
export { POEMS as DEMO_POEMS };

const paragraphs = (text: string) =>
  text
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/** The editor's JSON for plain paragraphs, with line breaks kept inside each one. */
export function toDoc(text: string) {
  return {
    type: "doc",
    content: paragraphs(text).map((p) => ({
      type: "paragraph",
      content: p
        .split("\n")
        .flatMap((line, i) => [
          ...(i ? [{ type: "hardBreak" }] : []),
          ...(line ? [{ type: "text", text: line }] : []),
        ]),
    })),
  };
}

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

/**
 * Puts the sample novels and poems on the author's shelf, published. Safe to run twice: anything
 * whose slug is already taken is left alone.
 */
export async function loadDemo(db: Database, authorId: string) {
  let added = 0;
  for (const [i, n] of DEMO_NOVELS.entries()) {
    const [taken] = await db.select({ id: books.id }).from(books).where(eq(books.slug, n.slug));
    if (taken) continue;
    const when = daysAgo(n.age);
    const total = n.chapters.reduce((sum, c) => sum + wordCount(c.text), 0);
    const [book] = await db
      .insert(books)
      .values({
        authorId,
        title: n.title,
        subtitle: n.subtitle ?? null,
        slug: n.slug,
        logline: n.logline,
        blurb: n.blurb,
        genre: n.genre,
        tags: [DEMO_TAG],
        coverStyle: { kind: "image", url: n.cover, titled: true },
        status: "published",
        visibility: "public",
        shelfPosition: 100 + i,
        wordCount: total,
        priceCents: n.price ?? null,
        currency: n.price ? "UGX" : null,
        publishedAt: when,
        createdAt: when,
        updatedAt: when,
      })
      .returning({ id: books.id });
    let number = 0;
    await db.insert(sections).values(
      n.chapters.map((c, position) => {
        const kind = c.kind ?? "chapter";
        if (kind === "chapter") number += 1;
        return {
          bookId: book!.id,
          kind,
          number: kind === "chapter" ? number : null,
          position,
          title: c.title,
          synopsis: c.synopsis,
          content: toDoc(c.text),
          contentText: paragraphs(c.text).join("\n\n"),
          wordCount: wordCount(c.text),
          status: "published" as const,
          // In a priced book only the chapters marked free stay open.
          isFreePreview: n.price ? c.free === true : true,
          finishedAt: when,
          publishedAt: when,
          createdAt: when,
          updatedAt: when,
        };
      }),
    );
    added++;
  }
  for (const p of POEMS) {
    const [taken] = await db.select({ id: poems.id }).from(poems).where(eq(poems.slug, p.slug));
    if (taken) continue;
    const when = daysAgo(p.age);
    await db.insert(poems).values({
      authorId,
      title: p.title,
      slug: p.slug,
      genre: p.genre,
      content: toDoc(p.text),
      contentText: p.text.trim(),
      aesthetic: p.aesthetic,
      status: "published",
      visibility: "public",
      publishedAt: when,
      createdAt: when,
      updatedAt: when,
    });
    added++;
  }
  return added;
}

/** Takes every sample back off the shelf. The author's own work is never touched. */
export async function removeDemo(db: Database, authorId: string) {
  const b = await db
    .delete(books)
    .where(and(eq(books.authorId, authorId), arrayContains(books.tags, [DEMO_TAG])))
    .returning({ id: books.id });
  const p = await db
    .delete(poems)
    .where(
      and(
        eq(poems.authorId, authorId),
        inArray(
          poems.slug,
          POEMS.map((x) => x.slug),
        ),
      ),
    )
    .returning({ id: poems.id });
  return b.length + p.length;
}

export async function findAuthor(db: Database) {
  const [author] = await db.select({ id: user.id }).from(user).where(eq(user.role, "author"));
  return author?.id ?? null;
}
