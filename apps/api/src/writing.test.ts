import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createHarness, type Caller, type Harness } from "./test/harness";

let h: Harness;
let call: Caller;
beforeAll(async () => {
  h = await createHarness();
});
beforeEach(async () => {
  await h.reset();
  call = (await h.author()).call;
});
afterAll(() => h.close());

const json = async (r: Response) => (await r.json()) as Record<string, any>;

describe("poems", () => {
  it("creates a poem with a default genre and filters by genre", async () => {
    const a = await json(await call("/studio/poems", { method: "POST", body: { title: "Moth" } }));
    expect(a.genre).toBe("emotional");
    await call("/studio/poems", { method: "POST", body: { title: "Crow", genre: "gothic" } });
    const gothic = await json(await call("/studio/poems?genre=gothic"));
    expect(gothic.map((p: any) => p.title)).toEqual(["Crow"]);
    expect((await call("/studio/poems?genre=nonsense")).status).toBe(400);
  });

  it("saves with a version check and never overwrites", async () => {
    const p = await json(await call("/studio/poems", { method: "POST", body: { title: "Moth" } }));
    const ok = await call(`/studio/poems/${p.id}`, {
      method: "PATCH",
      body: { version: 1, contentText: "line one\nline two", aesthetic: { template: "letter" } },
    });
    expect(ok.status).toBe(200);
    const stale = await call(`/studio/poems/${p.id}`, {
      method: "PATCH",
      body: { version: 1, contentText: "lost?" },
    });
    expect(stale.status).toBe(409);
    expect((await json(await call(`/studio/poems/${p.id}`))).contentText).toBe(
      "line one\nline two",
    );
  });

  it("trashes and restores", async () => {
    const p = await json(await call("/studio/poems", { method: "POST", body: { title: "Moth" } }));
    await call(`/studio/poems/${p.id}`, { method: "DELETE" });
    expect((await call(`/studio/poems/${p.id}`)).status).toBe(404);
    expect((await call(`/studio/poems/${p.id}/restore`, { method: "POST" })).status).toBe(200);
  });
});

describe("ideas", () => {
  it("captures, favourites, trashes and restores", async () => {
    const i = await json(
      await call("/studio/ideas", {
        method: "POST",
        body: { title: "A lighthouse keeper", tags: ["sea"] },
      }),
    );
    const fav = await json(
      await call(`/studio/ideas/${i.id}`, { method: "PATCH", body: { isFavourite: true } }),
    );
    expect(fav.isFavourite).toBe(true);
    await call(`/studio/ideas/${i.id}`, { method: "DELETE" });
    expect(await json(await call("/studio/ideas"))).toHaveLength(0);
    await call(`/studio/ideas/${i.id}/restore`, { method: "POST" });
    expect(await json(await call("/studio/ideas"))).toHaveLength(1);
  });

  it("promotes an idea to a book and links them", async () => {
    const i = await json(
      await call("/studio/ideas", {
        method: "POST",
        body: { title: "Lighthouse", body: { text: "A keeper who counts ships." } },
      }),
    );
    const res = await call(`/studio/ideas/${i.id}/promote`, {
      method: "POST",
      body: { to: "book" },
    });
    expect(res.status).toBe(201);
    const { book } = await json(res);
    expect(book.title).toBe("Lighthouse");
    expect(book.blurb).toBe("A keeper who counts ships.");
    const ideas = await json(await call("/studio/ideas"));
    expect(ideas[0].bookId).toBe(book.id);
  });

  it("promotes an idea to a draft poem", async () => {
    const i = await json(
      await call("/studio/ideas", {
        method: "POST",
        body: { title: "Tide", body: { text: "in, out" } },
      }),
    );
    const { poem } = await json(
      await call(`/studio/ideas/${i.id}/promote`, { method: "POST", body: { to: "poem" } }),
    );
    expect(poem.status).toBe("draft");
    expect(poem.contentText).toBe("in, out");
  });
});

describe("trash", () => {
  it("lists everything trashed and empties it for good", async () => {
    const book = await json(await call("/studio/books", { method: "POST", body: { title: "B" } }));
    const poem = await json(await call("/studio/poems", { method: "POST", body: { title: "P" } }));
    await call(`/studio/books/${book.id}`, { method: "DELETE" });
    await call(`/studio/poems/${poem.id}`, { method: "DELETE" });
    const trash = await json(await call("/studio/trash"));
    expect([trash.books.length, trash.poems.length]).toEqual([1, 1]);
    const emptied = await json(await call("/studio/trash/empty", { method: "POST" }));
    expect(emptied.removed).toBe(2);
    expect((await call(`/studio/books/${book.id}/restore`, { method: "POST" })).status).toBe(404);
  });

  it("purges only items trashed more than 30 days ago", async () => {
    const { sql } = await import("drizzle-orm");
    const old = await json(await call("/studio/ideas", { method: "POST", body: { title: "old" } }));
    const fresh = await json(
      await call("/studio/ideas", { method: "POST", body: { title: "new" } }),
    );
    await call(`/studio/ideas/${old.id}`, { method: "DELETE" });
    await call(`/studio/ideas/${fresh.id}`, { method: "DELETE" });
    await h.db.execute(
      sql`update ideas set deleted_at = now() - interval '31 days' where id = ${old.id}`,
    );
    const res = await json(await call("/studio/trash/purge", { method: "POST" }));
    expect(res.removed).toBe(1);
    expect((await json(await call("/studio/trash"))).ideas).toHaveLength(1);
  });

  it("does not empty someone else's trash", async () => {
    const { sql } = await import("drizzle-orm");
    await h.db.execute(
      sql`insert into "user" (id, name, email) values ('o', 'O', 'o@example.test')`,
    );
    await h.db.execute(
      sql`insert into ideas (author_id, title, deleted_at) values ('o', 'theirs', now())`,
    );
    await call("/studio/trash/empty", { method: "POST" });
    const left = await h.db.execute<{ n: number }>(sql`select count(*)::int as n from ideas`);
    expect(left[0]?.n).toBe(1);
  });
});

describe("pictures", () => {
  const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const send = (cookieCall: Caller, bytes: Uint8Array) =>
    cookieCall("/studio/pictures", { method: "POST", raw: bytes });

  it("stores a picture and serves it to anyone with its address", async () => {
    const res = await send(call, JPEG);
    expect(res.status).toBe(201);
    const { url } = await json(res);
    expect(url).toMatch(/^\/api\/pictures\/[0-9a-f-]{36}$/);
    const got = await h.anonymous(url.replace("/api", ""));
    expect(got.status).toBe(200);
    expect(got.headers.get("content-type")).toBe("image/jpeg");
    expect(got.headers.get("cache-control")).toContain("immutable");
    expect(new Uint8Array(await got.arrayBuffer())).toEqual(JPEG);
  });

  it("judges the file by its contents, so a page or script is refused", async () => {
    const res = await send(call, new TextEncoder().encode("<svg onload=alert(1)>........"));
    expect(res.status).toBe(400);
    expect((await send(call, new Uint8Array())).status).toBe(400);
  });

  it("lets only the author add pictures", async () => {
    expect((await send(h.anonymous, JPEG)).status).toBe(401);
    expect((await send((await h.reader()).call, JPEG)).status).toBe(403);
  });

  it("answers 404 for a picture that is not there", async () => {
    expect((await h.anonymous("/pictures/00000000-0000-4000-8000-000000000000")).status).toBe(404);
    expect((await h.anonymous("/pictures/nonsense")).status).toBe(400);
  });
});

describe("uploads", () => {
  it("says uploads are not set up when Cloudinary is missing", async () => {
    const res = await call("/studio/uploads/sign", { method: "POST" });
    expect(res.status).toBe(503);
    expect((await json(res)).error).toContain("not set up");
  });

  it("signs an upload when Cloudinary is configured", async () => {
    const configured = await createHarness({
      cloudinary: { cloudName: "demo", apiKey: "key", apiSecret: "secret" },
    });
    try {
      const { call: c } = await configured.author();
      const body = await json(await c("/studio/uploads/sign", { method: "POST" }));
      expect(body.cloudName).toBe("demo");
      expect(body.signature).toMatch(/^[a-f0-9]{40}$/);
      expect(JSON.stringify(body)).not.toContain("secret");
    } finally {
      await configured.close();
    }
  });
});
