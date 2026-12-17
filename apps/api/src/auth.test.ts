import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createHarness, PASSWORD, type Harness } from "./test/harness";

let h: Harness;
beforeAll(async () => {
  h = await createHarness();
});
afterAll(() => h.close());

describe("author sign-in", () => {
  it("signs the author in and recognises the session", async () => {
    const { call } = await h.author();
    const res = await call("/studio/me");
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ email: "author@example.test" });
  });

  it("refuses a wrong password", async () => {
    await h.author();
    const res = await h.app.request("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "author@example.test", password: PASSWORD + "x" }),
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.headers.getSetCookie()).toHaveLength(0);
  });

  it("refuses public sign-up", async () => {
    const res = await h.app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "intruder@example.test", password: PASSWORD, name: "X" }),
    });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});

describe("hardening", () => {
  it("sends security headers and refuses oversized bodies", async () => {
    const res = await h.anonymous("/health");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    const big = await h.app.request("/api/auth/sign-in/email", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": String(5 * 1024 * 1024) },
      body: "x".repeat(5 * 1024 * 1024),
    });
    expect(big.status).toBe(413);
  });
});

describe("studio access", () => {
  it("returns 401 without a session", async () => {
    for (const path of [
      "/studio/me",
      "/studio/books",
      "/studio/poems",
      "/studio/ideas",
      "/studio/trash",
    ]) {
      const res = await h.anonymous(path);
      expect(res.status, path).toBe(401);
    }
  });

  it("returns 503 for studio routes when auth is not configured", async () => {
    const { createApp } = await import("./app");
    const app = createApp({ db: h.db, auth: null });
    const res = await app.request("/api/studio/me");
    expect(res.status).toBe(503);
  });
});
