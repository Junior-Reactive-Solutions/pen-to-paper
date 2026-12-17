import { describe, expect, it, vi } from "vitest";
import type { Database } from "@ptp/db";
import { healthSchema } from "@ptp/shared";
import { createApp } from "./app";

function fakeDb(executor: (q: unknown) => Promise<unknown>) {
  return { execute: vi.fn(executor) } as unknown as Database;
}

describe("GET /health", () => {
  it("reports ok with the migration count when the database answers", async () => {
    let call = 0;
    const db = fakeDb(async () => (++call === 1 ? [{ "?column?": 1 }] : [{ n: 1 }]));
    const res = await createApp({ db, webOrigin: "http://localhost:7800" }).request("/health");
    expect(res.status).toBe(200);
    const body = healthSchema.parse(await res.json());
    expect(body.status).toBe("ok");
    expect(body.db).toMatchObject({ ok: true, migrations: 1 });
  });

  it("reports degraded with 503 when the database is down", async () => {
    const db = fakeDb(async () => {
      throw new Error("connection refused");
    });
    const res = await createApp({ db, webOrigin: "http://localhost:7800" }).request("/health");
    expect(res.status).toBe(503);
    const body = healthSchema.parse(await res.json());
    expect(body.status).toBe("degraded");
    expect(body.db.error).toBe("connection refused");
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const db = fakeDb(async () => []);
    const res = await createApp({ db, webOrigin: "http://localhost:7800" }).request("/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found" });
  });
});
