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

  it("lets readers register, but never as the author", async () => {
    const res = await h.app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "climber@example.test",
        password: PASSWORD,
        name: "X",
        role: "author",
      }),
    });
    // Better Auth refuses a field the form may not set; either way no author is made.
    const cookie = res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
    if (res.ok) {
      const me = await h.app.request("/api/account/me", { headers: { cookie } });
      expect(await me.json()).toMatchObject({ role: "reader" });
      const studio = await h.app.request("/api/studio/me", { headers: { cookie } });
      expect(studio.status).toBe(403);
    } else expect(res.status).toBeGreaterThanOrEqual(400);
  });
});

describe("accounts", () => {
  it("tells a reader and the author apart", async () => {
    const reader = await h.reader("someone@example.test");
    expect(await (await reader.call("/account/me")).json()).toMatchObject({ role: "reader" });
    expect((await reader.call("/studio/books")).status).toBe(403);
    const author = await h.author();
    expect(await (await author.call("/account/me")).json()).toMatchObject({ role: "author" });
    expect((await author.call("/studio/books")).status).toBe(200);
  });

  it("lets people change only their name, cleaned of markup and tricks", async () => {
    const reader = await h.reader("namer@example.test");
    const res = await reader.call("/account/me", {
      method: "PATCH",
      body: { name: "  <b>Ama</b>\u202e  Okot  " },
    });
    expect(res.status).toBe(200);
    expect(await (await reader.call("/account/me")).json()).toMatchObject({
      name: "bAma/b Okot",
      role: "reader",
    });
    // Role, email and any other field are refused, never quietly applied.
    for (const body of [
      { name: "Ama", role: "author" },
      { name: "Ama", email: "x@y.test" },
    ]) {
      expect((await reader.call("/account/me", { method: "PATCH", body })).status).toBe(400);
    }
    expect(
      (await reader.call("/account/me", { method: "PATCH", body: { name: "<>" } })).status,
    ).toBe(400);
    expect(await (await reader.call("/account/me")).json()).toMatchObject({ role: "reader" });
    expect(
      (await h.anonymous("/account/me", { method: "PATCH", body: { name: "Ama" } })).status,
    ).toBe(401);
  });

  it("asks for sign-in on account routes", async () => {
    expect((await h.anonymous("/account/me")).status).toBe(401);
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
