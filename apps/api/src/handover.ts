/**
 * Hands the studio to its real author. The new person first registers on the site as an
 * ordinary reader; then run:
 *   NEW_AUTHOR_EMAIL=... pnpm --filter @ptp/api handover
 * Everything on the shelf (books, poems, ideas) moves to that account, it becomes the author's,
 * and the previous author account is turned into an ordinary reader. Nothing is deleted.
 * Add --delete-old to remove the previous account as well.
 */
import { createDb, books, ideas, pictures, poems, user } from "@ptp/db";
import { and, eq, ne } from "drizzle-orm";

const email = process.env.NEW_AUTHOR_EMAIL?.trim().toLowerCase();
if (!email) {
  console.error("Set NEW_AUTHOR_EMAIL to the email the new author registered with.");
  process.exit(1);
}

const { db, client } = createDb();
try {
  const [next] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (!next) {
    console.error("No account has that email yet. Ask them to register on the site first.");
    process.exitCode = 1;
  } else {
    const olds = await db
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.role, "author"), ne(user.id, next.id)));
    await db.transaction(async (tx) => {
      await tx.update(user).set({ role: "author" }).where(eq(user.id, next.id));
      for (const old of olds) {
        await tx.update(books).set({ authorId: next.id }).where(eq(books.authorId, old.id));
        await tx.update(poems).set({ authorId: next.id }).where(eq(poems.authorId, old.id));
        await tx.update(ideas).set({ authorId: next.id }).where(eq(ideas.authorId, old.id));
        await tx.update(pictures).set({ authorId: next.id }).where(eq(pictures.authorId, old.id));
        if (process.argv.includes("--delete-old")) {
          await tx.delete(user).where(eq(user.id, old.id));
        } else {
          await tx.update(user).set({ role: "reader" }).where(eq(user.id, old.id));
        }
      }
    });
    console.log(
      `${email} is now the author. Moved the shelf from ${olds.length} previous account(s).`,
    );
  }
} finally {
  await client.end();
}
