/**
 * Puts sample novels and poems in the Reading Room, so there is something to read before the
 * author has published her own. Run after the author account exists:
 *   pnpm --filter @ptp/api seed:demo            (add the samples)
 *   pnpm --filter @ptp/api seed:demo --remove   (take them all away again)
 * Samples are tagged "example" and can also be deleted one by one from the studio.
 */
import { createDb } from "@ptp/db";
import { findAuthor, loadDemo, removeDemo } from "./demo/load";

const { db, client } = createDb();
try {
  const authorId = await findAuthor(db);
  if (!authorId) {
    console.error("No author account yet. Run the seed script first, then this one.");
    process.exitCode = 1;
  } else if (process.argv.includes("--remove")) {
    console.log(`Removed ${await removeDemo(db, authorId)} sample books and poems.`);
  } else {
    console.log(`Added ${await loadDemo(db, authorId)} sample books and poems.`);
  }
} finally {
  await client.end();
}
