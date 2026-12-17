/**
 * Vercel Function entry. Bundled by tsup into /api/index.js (see tsup.config.ts) and served for every /api/* request.
 */
import { createDb } from "@ptp/db";
import { createApp } from "./app";
import { settingsFromEnv } from "./config";

const url = process.env.DATABASE_URL;
if (!url)
  console.error("DATABASE_URL is not set; /api/health will report the database as unreachable.");

// One connection per function instance; Neon's pooler multiplexes them.
const { db } = createDb(url, { max: 1 });
const environment = process.env.VERCEL_ENV ?? "production";
const app = createApp({
  db,
  environment,
  ...settingsFromEnv(db, process.env, { production: environment === "production" }),
});

export default { fetch: app.fetch };
