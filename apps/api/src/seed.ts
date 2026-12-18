/**
 * Creates the author account. Run once per database:
 *   AUTHOR_EMAIL=... AUTHOR_PASSWORD=... pnpm --filter @ptp/api seed
 * The password is read from the environment and is never stored in the repository.
 */
import { createDb } from "@ptp/db";
import { eq } from "drizzle-orm";
import { user } from "@ptp/db";
import { randomBytes } from "node:crypto";
import { createAuth } from "./auth";

const email = process.env.AUTHOR_EMAIL;
const password = process.env.AUTHOR_PASSWORD;
const name = process.env.AUTHOR_NAME ?? "The Author";
if (!email || !password) {
  console.error("Set AUTHOR_EMAIL and AUTHOR_PASSWORD (at least 10 characters) and run again.");
  process.exit(1);
}

const { db, client } = createDb();
try {
  const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (existing.length) {
    await db.update(user).set({ role: "author" }).where(eq(user.email, email));
    console.log("The account already exists. It is marked as the author's.");
  } else {
    const auth = createAuth(db, { secret: randomBytes(32).toString("hex") });
    await auth.api.signUpEmail({ body: { email, password, name } });
    await db.update(user).set({ role: "author" }).where(eq(user.email, email));
    console.log(`Author account created for ${email}.`);
  }
} finally {
  await client.end();
}
