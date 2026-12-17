import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "./client";

const migrationsFolder = fileURLToPath(new URL("../drizzle", import.meta.url));

const { db, client } = createDb();
try {
  await migrate(db, { migrationsFolder });
  console.log("Migrations applied.");
} finally {
  await client.end();
}
