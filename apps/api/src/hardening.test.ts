import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { rateLimit } from "@ptp/db";
import { createAuth } from "./auth";
import { createHarness, type Caller, type Harness } from "./test/harness";

let h: Harness;
let call: Caller;
beforeAll(async () => {
  h = await createHarness();
  call = (await h.author()).call;
});
afterAll(() => h.close());

const json = async (r: Response) => (await r.json()) as Record<string, any>;
const send = (path: string, method: string, body: unknown) => call(path, { method, body });

describe("characters the database cannot hold", () => {
  it("drops them from a chapter instead of refusing to save it", async () => {
    const b = await json(await send("/studio/books", "POST", { title: "A\u0000B" }));
    expect(b.title).toBe("AB");
    const s = await json(await send(`/studio/books/${b.id}/sections`, "POST", { title: "One" }));
    const text = "moths\u0000 gather \ud800here, with \\u0000 typed out and a \ud83d\udd6f";
    const res = await send(`/studio/sections/${s.id}`, "PATCH", {
      version: s.version,
      contentText: text,
      content: { type: "doc", content: [{ type: "text", text }] },
    });
    expect(res.status).toBe(200);
    const saved = await json(await call(`/studio/sections/${s.id}`));
    const want = "moths gather \ufffdhere, with \\u0000 typed out and a \ud83d\udd6f";
    expect(saved.contentText).toBe(want);
    expect(saved.content.content[0].text).toBe(want);
  });

  it("answers odd addresses and searches plainly", async () => {
    expect((await h.anonymous("/public/books/%00")).status).toBe(400);
    expect((await h.anonymous("/public/books/a%00")).status).toBe(404);
    expect((await h.anonymous("/share/n/%00")).status).toBe(404);
    expect((await h.anonymous("/public/search?q=%00")).status).toBe(400);
    expect((await h.anonymous("/public/search?q=a%00")).status).toBe(200);
  });
});

describe("cover and poem looks", () => {
  it("keeps only the settings a cover has", async () => {
    const b = await json(await send("/studio/books", "POST", { title: "Cover" }));
    const patch = (coverStyle: unknown) => send(`/studio/books/${b.id}`, "PATCH", { coverStyle });
    const own = { kind: "image", url: "/api/pictures/e329f9fc-52d6-4a5f-ab8d-e24930d36ea6" };
    const ok = await patch({ ...own, junk: "x".repeat(1000) });
    expect(ok.status).toBe(200);
    expect((await json(ok)).coverStyle).toEqual(own);
    expect((await patch({ kind: "cloth", cloth: "ink", ornament: "nib" })).status).toBe(200);
    for (const url of [
      "javascript:alert(1)",
      "https://evil.test/a.jpg",
      "https://images.unsplash.com.evil.test/a.jpg",
      "/api/pictures/../studio/me",
    ])
      expect((await patch({ kind: "image", url })).status).toBe(400);
  });

  it("keeps only the settings a poem look has", async () => {
    const p = await json(await send("/studio/poems", "POST", { title: "Look" }));
    const patch = (aesthetic: unknown) =>
      send(`/studio/poems/${p.id}`, "PATCH", { version: p.version, aesthetic });
    expect((await patch({ background: { url: "javascript:alert(1)" } })).status).toBe(400);
    expect((await patch({ font: "x".repeat(10_000) })).status).toBe(400);
    const look = { font: "caveat", background: { kind: "preset", focal: { x: 5, y: 50 } } };
    const ok = await patch({ ...look, junk: "x".repeat(1000) });
    expect(ok.status).toBe(200);
    expect((await json(ok)).aesthetic).toEqual(look);
  });
});

describe("password guessing", () => {
  it("is counted across servers, not separately on each one", async () => {
    await h.db.delete(rateLimit);
    const server = () => createAuth(h.db, { secret: "s".repeat(40), production: true });
    const guess = (auth: ReturnType<typeof server>, ip: string) =>
      auth.handler(
        new Request("https://site.test/api/auth/sign-in/email", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": ip },
          body: JSON.stringify({ email: "author@example.test", password: "wrong-password-1" }),
        }),
      );
    const [one, two] = [server(), server()];
    for (let i = 0; i < 6; i++)
      expect((await guess(i % 2 ? one : two, "203.0.113.7")).status).toBe(401);
    expect((await guess(one, "203.0.113.7")).status).toBe(429);
    expect((await guess(two, "203.0.113.7")).status).toBe(429);
    expect((await guess(two, "203.0.113.8")).status).toBe(401);
    // Both servers above share this process's memory, so look for the shared count itself.
    const rows = await h.db.select().from(rateLimit);
    expect(rows.map((r) => r.count).sort()).toEqual([1, 6]);
  });
});
