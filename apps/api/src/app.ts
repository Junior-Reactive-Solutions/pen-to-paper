import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { logger } from "hono/logger";
import { sql } from "drizzle-orm";
import type { Database } from "@ptp/db";
import { healthSchema, type DbHealth, type Health } from "@ptp/shared";
import type { Auth } from "./auth";
import { swaggerHtml } from "./docs";
import { registerStudio, type CloudinaryConfig } from "./routes/studio";
import { registerAccount } from "./routes/account";
import type { PaymentProvider } from "./billing/provider";
import { HttpError } from "./routes/common";
import { registerPublic } from "./routes/public";
import { registerShare } from "./routes/share";
import { fileLoader } from "./share";

const startedAt = Date.now();
export const API_VERSION = "0.2.0";

export interface AppDeps {
  db: Database;
  webOrigin?: string;
  version?: string;
  /** "local" | "preview" | "production" — shown on /api/meta. */
  environment?: string;
  /** Better Auth instance. null means auth is not configured, so studio routes answer 503. */
  auth?: Auth | null;
  cloudinary?: CloudinaryConfig | null;
  /** Mixed into the hash that makes anonymous like-device ids unrecognisable. */
  deviceSecret?: string;
  /** The public address, for canonical links and the sitemap. Left unset, the request's own origin is used. */
  siteUrl?: string;
  /** Reads the built index.html that share pages are made from. */
  loadIndexHtml?: () => Promise<string>;
  /** The mobile money aggregator. null keeps payments closed and every chapter free. */
  payments?: PaymentProvider | null;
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

const errorSchema = z.object({ error: z.string() });

const healthRoute = createRoute({
  method: "get",
  path: "/health",
  tags: ["System"],
  summary: "Check the studio is awake",
  description:
    "Confirms the API is running and can reach the database. Also used to wake the API before writing starts.",
  responses: {
    200: {
      description: "API and database are healthy",
      content: { "application/json": { schema: healthSchema } },
    },
    503: {
      description: "API is up but the database is not reachable",
      content: { "application/json": { schema: healthSchema } },
    },
  },
});

const metaRoute = createRoute({
  method: "get",
  path: "/meta",
  tags: ["System"],
  summary: "About this API",
  responses: {
    200: {
      description: "Name, version and environment",
      content: {
        "application/json": {
          schema: z.object({
            name: z.string(),
            version: z.string(),
            environment: z.string(),
            docs: z.string(),
            spec: z.string(),
          }),
        },
      },
    },
  },
});

export function createApp({
  db,
  webOrigin,
  version = API_VERSION,
  environment = "local",
  auth = null,
  cloudinary = null,
  deviceSecret = "dev-device-secret",
  siteUrl,
  loadIndexHtml = fileLoader(),
  payments: provider = null,
}: AppDeps) {
  const app = new OpenAPIHono().basePath("/api");

  app.use("*", logger());
  // The docs page loads Swagger UI from a CDN and runs inline styles, so only the API paths get the strict policy.
  app.use("*", async (c, next) => {
    if (c.req.path === "/api/docs") return next();
    return secureHeaders()(c, next);
  });
  app.use(
    "*",
    bodyLimit({
      maxSize: 4 * 1024 * 1024,
      onError: (c) => c.json({ error: "That request is too large." }, 413),
    }),
  );
  // The web app calls /api on its own origin, so CORS only matters for local tools.
  if (webOrigin) app.use("*", cors({ origin: webOrigin, credentials: true }));

  app.openapi(healthRoute, async (c) => {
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

  app.openapi(metaRoute, (c) =>
    c.json(
      {
        name: "Pen to Paper API",
        version,
        environment,
        docs: "/api/docs",
        spec: "/api/openapi.json",
      },
      200,
    ),
  );

  if (auth) app.on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw));
  registerStudio(app, { db, auth, cloudinary });
  registerShare(app, { db, siteUrl, loadIndexHtml });
  registerAccount(app, { db, auth, provider });
  registerPublic(app, {
    db,
    deviceSecret,
    secureCookies: environment === "production",
    auth,
    billingOn: provider !== null,
  });

  app.doc("/openapi.json", {
    openapi: "3.1.0",
    info: {
      title: "Pen to Paper API",
      version,
      description:
        "The API behind Pen to Paper: a writing studio and little library for novels and poems.\n\nUse **Try it out** on any endpoint to call it from this page.",
    },
    tags: [
      { name: "System", description: "Health and information about the API itself." },
      { name: "Studio", description: "The author's private workspace. Requires sign-in." },
      { name: "Reading Room", description: "Published work, readable by anyone." },
      {
        name: "Account",
        description: "Reader and author accounts, and mobile money payments for paid books.",
      },
    ],
  });

  app.get("/docs", (c) => c.html(swaggerHtml("/api/openapi.json")));

  app.notFound((c) => c.json(errorSchema.parse({ error: "Not found" }), 404));
  app.onError((err, c) => {
    if (err instanceof HttpError) {
      return c.json({ error: err.message, ...err.extra }, err.status);
    }
    console.error(err);
    return c.json({ error: "Something went wrong on our side." }, 500);
  });

  return app;
}

export type App = ReturnType<typeof createApp>;
