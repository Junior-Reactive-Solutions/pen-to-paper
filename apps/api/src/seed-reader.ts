/**
 * Creates a reader account. Run once per person:
 *   READER_EMAIL=... READER_PASSWORD=... READER_NAME=... pnpm --filter @ptp/api seed:reader
 * The password is read from the environment and is never stored in the repository.
 */
import { createDb, user } from "@ptp/db";
import { eq } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { createAuth } from "./auth";

const email = process.env.READER_EMAIL?.trim().toLowerCase();
const password = process.env.READER_PASSWORD;
const name = process.env.READER_NAME ?? "Reader";
if (!email || !password) {
  console.error("Set READER_EMAIL and READER_PASSWORD (at least 10 characters) and run again.");
  process.exit(1);
}

const { db, client } = createDb();
try {
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (existing) {
    console.log("That account already exists; nothing changed.");
  } else {
    const auth = createAuth(db, { secret: randomBytes(32).toString("hex") });
    await auth.api.signUpEmail({ body: { email, password, name } });
    console.log(`Reader account created for ${email}.`);
  }
} finally {
  await client.end();
}
