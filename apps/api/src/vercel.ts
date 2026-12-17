/**
 * Vercel Function entry. Bundled by tsup into /api/index.js (see tsup.config.ts) and served for every /api/* request.
 */
import { createDb } from "@ptp/db";
import { createApp } from "./app";

const url = process.env.DATABASE_URL;
if (!url)
  console.error("DATABASE_URL is not set; /api/health will report the database as unreachable.");

// One connection per function instance; Neon's pooler multiplexes them.
const { db } = createDb(url, { max: 1 });
const app = createApp({ db, environment: process.env.VERCEL_ENV ?? "production" });

export default { fetch: app.fetch };
