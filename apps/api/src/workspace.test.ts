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
async function book() {
  return json(await call("/studio/books", { method: "POST", body: { title: "B" } }));
}
async function chapter(bookId: string, title = "") {
  return json(await call(`/studio/books/${bookId}/sections`, { method: "POST", body: { title } }));
}

describe("story notes", () => {
  it("returns all five kinds, empty at first", async () => {
    const b = await book();
    const notes = (await json(await call(`/studio/books/${b.id}/notes`))) as any;
    expect(notes.map((n: any) => n.kind)).toEqual([
      "plot",
      "summary",
      "characters",
      "world",
      "research",
    ]);
    expect(notes.every((n: any) => n.body === "")).toBe(true);
  });

  it("saves and overwrites one note without touching the others", async () => {
    const b = await book();
    await call(`/studio/books/${b.id}/notes/plot`, { method: "PUT", body: { body: "first" } });
    await call(`/studio/books/${b.id}/notes/plot`, { method: "PUT", body: { body: "second" } });
    await call(`/studio/books/${b.id}/notes/world`, {
      method: "PUT",
      body: { body: "a salt marsh" },
    });
    const notes = (await json(await call(`/studio/books/${b.id}/notes`))) as any;
    expect(notes.find((n: any) => n.kind === "plot").body).toBe("second");
    expect(notes.find((n: any) => n.kind === "world").body).toBe("a salt marsh");
    expect(notes.find((n: any) => n.kind === "summary").body).toBe("");
  });

  it("rejects an unknown kind", async () => {
    const b = await book();
    const res = await call(`/studio/books/${b.id}/notes/gossip`, {
      method: "PUT",
      body: { body: "x" },
    });
    expect(res.status).toBe(400);
  });
});

describe("manuscript", () => {
  it("returns every chapter in order with its text", async () => {
    const b = await book();
    const c1 = await chapter(b.id, "A");
    const c2 = await chapter(b.id, "B");
    await call(`/studio/sections/${c1.id}`, {
      method: "PATCH",
      body: { version: 1, contentText: "alpha" },
    });
    await call(`/studio/sections/${c2.id}`, {
      method: "PATCH",
      body: { version: 1, contentText: "beta" },
    });
    const m = await json(await call(`/studio/books/${b.id}/manuscript`));
    expect(m.sections.map((s: any) => s.contentText)).toEqual(["alpha", "beta"]);
  });
});

describe("shelf counts", () => {
  it("lists a chapter count with each book", async () => {
    const b = await book();
    await chapter(b.id);
    await chapter(b.id);
    await call(`/studio/books/${b.id}/sections`, { method: "POST", body: { kind: "prologue" } });
    const list = await json(await call("/studio/books"));
    expect(list[0].chapterCount).toBe(2);
  });
});

describe("chapter history", () => {
  it("lists revisions and restores one, keeping the current text first", async () => {
    const b = await book();
    const ch = await chapter(b.id, "T");
    await call(`/studio/sections/${ch.id}`, {
      method: "PATCH",
      body: { version: 1, contentText: "the first draft" },
    });
    await call(`/studio/sections/${ch.id}/finish`, { method: "POST" }); // keeps a revision
    const revs = (await json(await call(`/studio/sections/${ch.id}/revisions`))) as any;
    expect(revs).toHaveLength(1);
    expect(revs[0].reason).toBe("finished");
    expect(revs[0].words).toBe(3);
    const cur = await json(await call(`/studio/sections/${ch.id}`));
    await call(`/studio/sections/${ch.id}`, {
      method: "PATCH",
      body: { version: cur.version, contentText: "a rewrite that I regret" },
    });
    const res = await json(
      await call(`/studio/sections/${ch.id}/revisions/${revs[0].id}/restore`, { method: "POST" }),
    );
    expect(res.contentText).toBe("the first draft");
    const after = (await json(await call(`/studio/sections/${ch.id}/revisions`))) as any;
    expect(after.map((r: any) => r.reason)).toContain("before-restore");
    expect(after.find((r: any) => r.reason === "before-restore").words).toBe(5);
  });

  it("will not restore a revision of another chapter", async () => {
    const b = await book();
    const a = await chapter(b.id);
    const other = await chapter(b.id);
    await call(`/studio/sections/${a.id}/finish`, { method: "POST" });
    const [rev] = (await json(await call(`/studio/sections/${a.id}/revisions`))) as any;
    const res = await call(`/studio/sections/${other.id}/revisions/${rev.id}/restore`, {
      method: "POST",
    });
    expect(res.status).toBe(404);
  });
});
