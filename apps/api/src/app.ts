import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { sql } from "drizzle-orm";
import type { Database } from "@ptp/db";
import type { DbHealth, Health } from "@ptp/shared";

const startedAt = Date.now();

export interface AppDeps {
  db: Database;
  webOrigin: string;
  version?: string;
}

async function checkDb(db: Database): Promise<DbHealth> {
  const t0 = performance.now();
  try {
    await db.execute(sql`select 1`);
    const latencyMs = Math.round(performance.now() - t0);
    let migrations: number | null = null;
    try {
      const rows = await db.execute<{ n: number }>(
        sql`select count(*)::int as n from drizzle.__drizzle_migrations`,
      );
      migrations = rows[0]?.n ?? 0;
    } catch {
      // The migrations table does not exist until the first migration runs.
      migrations = 0;
    }
    return { ok: true, latencyMs, migrations };
  } catch (err) {
    return {
      ok: false,
      latencyMs: null,
      migrations: null,
      error: err instanceof Error ? err.message : "Database unreachable",
    };
  }
}

export function createApp({ db, webOrigin, version = "0.1.0" }: AppDeps) {
  const app = new Hono();

  app.use("*", logger());
  // In production the web app calls /api on its own origin, so CORS is only needed for local tools.
  app.use("*", cors({ origin: webOrigin, credentials: true }));

  app.get("/health", async (c) => {
    const dbHealth = await checkDb(db);
    const body: Health = {
      status: dbHealth.ok ? "ok" : "degraded",
      service: "pen-to-paper-api",
      version,
      uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
      time: new Date().toISOString(),
      db: dbHealth,
    };
    return c.json(body, dbHealth.ok ? 200 : 503);
  });

  app.notFound((c) => c.json({ error: "Not found" }, 404));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "Something went wrong on our side." }, 500);
  });

  return app;
}

export type App = ReturnType<typeof createApp>;
