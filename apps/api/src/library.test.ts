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
async function newBook(title = "The Salt Road") {
  const res = await call("/studio/books", { method: "POST", body: { title } });
  expect(res.status).toBe(201);
  return json(res);
}
async function newChapter(bookId: string, body: Record<string, unknown> = {}) {
  const res = await call(`/studio/books/${bookId}/sections`, { method: "POST", body });
  expect(res.status).toBe(201);
  return json(res);
}

describe("books", () => {
  it("creates a book with a unique slug", async () => {
    const a = await newBook("Same Title");
    const b = await newBook("Same Title");
    expect(a.slug).toBe("same-title");
    expect(b.slug).toBe("same-title-2");
    expect(a.status).toBe("outline");
    expect(a.visibility).toBe("private");
  });

  it("rejects a bad payload with a readable message", async () => {
    const res = await call("/studio/books", { method: "POST", body: { title: "" } });
    expect(res.status).toBe(400);
    expect((await json(res)).error).toContain("title");
  });

  it("lists, opens and updates a book, stamping publishedAt once", async () => {
    const book = await newBook();
    const list = await json(await call("/studio/books"));
    expect(list).toHaveLength(1);
    const patched = await json(
      await call(`/studio/books/${book.id}`, {
        method: "PATCH",
        body: { status: "published", visibility: "public", tags: ["sea"] },
      }),
    );
    expect(patched.publishedAt).toBeTruthy();
    const again = await json(
      await call(`/studio/books/${book.id}`, { method: "PATCH", body: { status: "published" } }),
    );
    expect(again.publishedAt).toBe(patched.publishedAt);
  });

  it("refuses a web address someone else uses", async () => {
    const a = await newBook("One");
    const b = await newBook("Two");
    const res = await call(`/studio/books/${b.id}`, { method: "PATCH", body: { slug: a.slug } });
    expect(res.status).toBe(409);
  });

  it("soft deletes to the trash and restores", async () => {
    const book = await newBook();
    await call(`/studio/books/${book.id}`, { method: "DELETE" });
    expect(await json(await call("/studio/books"))).toHaveLength(0);
    expect((await call(`/studio/books/${book.id}`)).status).toBe(404);
    const trash = await json(await call("/studio/trash"));
    expect(trash.books).toHaveLength(1);
    const restored = await call(`/studio/books/${book.id}/restore`, { method: "POST" });
    expect(restored.status).toBe(200);
    expect(await json(await call("/studio/books"))).toHaveLength(1);
  });

  it("returns 404 for a malformed id instead of crashing", async () => {
    expect((await call("/studio/books/not-a-uuid")).status).toBe(400);
  });
});

describe("chapters", () => {
  it("numbers chapters but not the prologue or epilogue", async () => {
    const book = await newBook();
    const pro = await newChapter(book.id, { kind: "prologue" });
    const c1 = await newChapter(book.id);
    const c2 = await newChapter(book.id);
    const epi = await newChapter(book.id, { kind: "epilogue" });
    expect([pro.number, c1.number, c2.number, epi.number]).toEqual([null, 1, 2, null]);
  });

  it("renumbers after reordering and after deleting", async () => {
    const book = await newBook();
    const c1 = await newChapter(book.id, { title: "A" });
    const c2 = await newChapter(book.id, { title: "B" });
    await call(`/studio/books/${book.id}/sections/order`, {
      method: "POST",
      body: { ids: [c2.id, c1.id] },
    });
    let open = await json(await call(`/studio/books/${book.id}`));
    expect(open.sections.map((s: any) => [s.title, s.number])).toEqual([
      ["B", 1],
      ["A", 2],
    ]);
    await call(`/studio/sections/${c2.id}`, { method: "DELETE" });
    open = await json(await call(`/studio/books/${book.id}`));
    expect(open.sections.map((s: any) => [s.title, s.number])).toEqual([["A", 1]]);
  });

  it("rejects an order list that misses a chapter", async () => {
    const book = await newBook();
    const c1 = await newChapter(book.id);
    await newChapter(book.id);
    const res = await call(`/studio/books/${book.id}/sections/order`, {
      method: "POST",
      body: { ids: [c1.id] },
    });
    expect(res.status).toBe(400);
  });

  it("saves text, counts words and bumps the version", async () => {
    const book = await newBook();
    const ch = await newChapter(book.id);
    const saved = await json(
      await call(`/studio/sections/${ch.id}`, {
        method: "PATCH",
        body: {
          version: ch.version,
          contentText: "It was a dark and stormy night.",
          content: { a: 1 },
        },
      }),
    );
    expect(saved.wordCount).toBe(7);
    expect(saved.version).toBe(ch.version + 1);
    const open = await json(await call(`/studio/books/${book.id}`));
    expect(open.wordCount).toBe(7);
  });

  it("never overwrites: a stale save gets 409 and the current copy", async () => {
    const book = await newBook();
    const ch = await newChapter(book.id);
    await call(`/studio/sections/${ch.id}`, {
      method: "PATCH",
      body: { version: 1, contentText: "first device" },
    });
    const stale = await call(`/studio/sections/${ch.id}`, {
      method: "PATCH",
      body: { version: 1, contentText: "second device, old version" },
    });
    expect(stale.status).toBe(409);
    const body = await json(stale);
    expect(body.current.contentText).toBe("first device");
    const stored = await json(await call(`/studio/sections/${ch.id}`));
    expect(stored.contentText).toBe("first device");
  });

  it("keeps a revision every 20 saves", async () => {
    const book = await newBook();
    const ch = await newChapter(book.id);
    let version = ch.version;
    for (let i = 0; i < 19; i++) {
      const r = await json(
        await call(`/studio/sections/${ch.id}`, {
          method: "PATCH",
          body: { version, contentText: `draft ${i}` },
        }),
      );
      version = r.version;
    }
    expect(version).toBe(20);
    const { rows } = {
      rows: await h.db.execute<{ n: number }>(
        await import("drizzle-orm").then((m) => m.sql`select count(*)::int as n from revisions`),
      ),
    };
    expect(rows[0]?.n).toBe(1);
  });

  it("finishes a chapter and opens the next one", async () => {
    const book = await newBook();
    const ch = await newChapter(book.id);
    const res = await json(await call(`/studio/sections/${ch.id}/finish`, { method: "POST" }));
    expect(res.finished.status).toBe("finished");
    expect(res.finished.finishedAt).toBeTruthy();
    expect(res.next.number).toBe(2);
    const again = await json(await call(`/studio/sections/${ch.id}/finish`, { method: "POST" }));
    expect(again.next.id).toBe(res.next.id);
    const open = await json(await call(`/studio/books/${book.id}`));
    expect(open.sections).toHaveLength(2);
  });

  it("does not open a chapter after the epilogue", async () => {
    const book = await newBook();
    const epi = await newChapter(book.id, { kind: "epilogue" });
    const res = await json(await call(`/studio/sections/${epi.id}/finish`, { method: "POST" }));
    expect(res.next).toBeNull();
  });

  it("deletes and restores a chapter, keeping counts right", async () => {
    const book = await newBook();
    const ch = await newChapter(book.id);
    await call(`/studio/sections/${ch.id}`, {
      method: "PATCH",
      body: { version: 1, contentText: "one two three" },
    });
    await call(`/studio/sections/${ch.id}`, { method: "DELETE" });
    expect((await json(await call(`/studio/books/${book.id}`))).wordCount).toBe(0);
    await call(`/studio/sections/${ch.id}/restore`, { method: "POST" });
    expect((await json(await call(`/studio/books/${book.id}`))).wordCount).toBe(3);
  });
});

describe("one author only sees their own work", () => {
  it("cannot reach another author's book", async () => {
    const book = await newBook();
    const { sql } = await import("drizzle-orm");
    await h.db.execute(
      sql`insert into "user" (id, name, email) values ('other', 'Other', 'other@example.test')`,
    );
    await h.db.execute(sql`update books set author_id = 'other' where id = ${book.id}`);
    expect((await call(`/studio/books/${book.id}`)).status).toBe(404);
    expect(await json(await call("/studio/books"))).toHaveLength(0);
  });
});
