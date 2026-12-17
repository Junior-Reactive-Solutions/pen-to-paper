import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export const DEFAULT_DATABASE_URL = "postgres://pentopaper:pentopaper@localhost:7832/pentopaper";

export interface CreateDbOptions {
  /** Max connections. Use 1 in serverless functions (Neon's pooler does the pooling). */
  max?: number;
}

export function createDb(
  url: string = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL,
  { max = 5 }: CreateDbOptions = {},
) {
  // Neon (and its pooler) require TLS; the local Docker database does not.
  const isLocal = /localhost|127\.0\.0\.1/.test(url);
  const client = postgres(url, {
    max,
    idle_timeout: 20,
    ssl: isLocal ? false : "require",
    // The Neon pooler (pgbouncer) does not support prepared statements.
    prepare: isLocal,
  });
  return { db: drizzle(client, { schema }), client };
}

export type Database = ReturnType<typeof createDb>["db"];
