import { serve } from "@hono/node-server";
import { createDb } from "@ptp/db";
import { PORTS } from "@ptp/shared";
import { createApp } from "./app";
import { settingsFromEnv } from "./config";

const port = Number(process.env.API_PORT ?? PORTS.api);
const webOrigin = process.env.WEB_ORIGIN ?? `http://localhost:${PORTS.web}`;

const { db, client } = createDb();
const app = createApp({
  db,
  webOrigin,
  ...settingsFromEnv(db, process.env, { production: false, webOrigin }),
});

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Pen to Paper API listening on http://localhost:${info.port}`);
  console.log(`Interactive docs: http://localhost:${info.port}/api/docs`);
});

function shutdown() {
  server.close();
  void client.end().finally(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
