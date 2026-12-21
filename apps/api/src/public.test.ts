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

/** A published novel with one published and one draft chapter, plus a private novel. */
async function seed() {
  const live = await json(
    await call("/studio/books", {
      method: "POST",
      body: { title: "Open Book", blurb: "A tale of moths." },
    }),
  );
  await call(`/studio/books/${live.id}`, {
    method: "PATCH",
    body: { status: "published", visibility: "public" },
  });
  const c1 = await json(
    await call(`/studio/books/${live.id}/sections`, { method: "POST", body: { title: "Dusk" } }),
  );
  const c2 = await json(
    await call(`/studio/books/${live.id}/sections`, {
      method: "POST",
      body: { title: "Secret draft" },
    }),
  );
  await call(`/studio/sections/${c1.id}`, {
    method: "PATCH",
    body: { version: 1, status: "published", contentText: "The moths gathered at the lamp." },
  });
  await call(`/studio/sections/${c2.id}`, {
    method: "PATCH",
    body: { version: 1, contentText: "Unfinished moths secrets." },
  });
  const hidden = await json(
    await call("/studio/books", { method: "POST", body: { title: "Hidden Moths" } }),
  );
  return { live, c1, c2, hidden };
}

describe("Reading Room", () => {
  it("lists only published, public novels", async () => {
    const { live } = await seed();
    const list = await json(await h.anonymous("/public/books"));
    expect(list.map((b: any) => b.id)).toEqual([live.id]);
  });

  it("shows only published chapters, and hides drafts everywhere", async () => {
    const { live, c1, c2 } = await seed();
    const book = await json(await h.anonymous(`/public/books/${live.slug}`));
    expect(book.chapters.map((c: any) => c.id)).toEqual([c1.id]);
    expect(book.author).toBe("The Author");
    expect((await h.anonymous(`/public/books/${live.slug}/chapters/${c2.id}`)).status).toBe(404);
    const read = await json(await h.anonymous(`/public/books/${live.slug}/chapters/${c1.id}`));
    expect(read.contentText).toContain("moths");
    expect(read.nextId).toBeNull();
  });

  it("returns 404 for a private novel by its slug", async () => {
    const { hidden } = await seed();
    expect((await h.anonymous(`/public/books/${hidden.slug}`)).status).toBe(404);
  });

  it("serves published poems and hides drafts", async () => {
    const pub = await json(
      await call("/studio/poems", { method: "POST", body: { title: "Lamp", genre: "romance" } }),
    );
    await call(`/studio/poems/${pub.id}`, {
      method: "PATCH",
      body: { version: 1, status: "published", visibility: "public", contentText: "glow" },
    });
    await call("/studio/poems", { method: "POST", body: { title: "Draft poem" } });
    const list = await json(await h.anonymous("/public/poems"));
    expect(list.map((p: any) => p.title)).toEqual(["Lamp"]);
    expect((await json(await h.anonymous("/public/poems?genre=gothic"))).length).toBe(0);
    const one = await h.anonymous(`/public/poems/${pub.slug}`);
    expect(one.status).toBe(200);
    expect((await json(one)).author).toBe("The Author");
  });

  it("no public search result leaks a draft, a private book or an idea", async () => {
    await seed();
    await call("/studio/ideas", { method: "POST", body: { title: "moths idea" } });
    const res = await json(await h.anonymous("/public/search?q=moths"));
    expect(res.novels.map((n: any) => n.title)).toEqual(["Open Book"]);
    expect(res.chapters.map((c: any) => c.title)).toEqual(["Dusk"]);
    expect(res.ideas).toEqual([]);
  });
});

describe("studio search", () => {
  it("finds drafts, private books and ideas, grouped", async () => {
    await seed();
    await call("/studio/ideas", { method: "POST", body: { title: "moths idea" } });
    const res = await json(await call("/studio/search?q=moths"));
    expect(res.novels.map((n: any) => n.title).sort()).toEqual(["Hidden Moths", "Open Book"]);
    expect(res.chapters.map((c: any) => c.title).sort()).toEqual(["Dusk", "Secret draft"]);
    expect(res.ideas).toHaveLength(1);
  });

  it("treats % in a query as a plain character", async () => {
    await call("/studio/books", { method: "POST", body: { title: "100% True" } });
    await call("/studio/books", { method: "POST", body: { title: "Other" } });
    const res = await json(await call("/studio/search?q=100%25"));
    expect(res.novels.map((n: any) => n.title)).toEqual(["100% True"]);
  });

  it("rejects an empty query", async () => {
    expect((await call("/studio/search?q=")).status).toBe(400);
  });
});

describe("hearts", () => {
  function device(res: Response) {
    return res.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
  }

  it("counts one heart per device, however many times it is pressed", async () => {
    const { live } = await seed();
    const first = await h.anonymous(`/public/likes/book/${live.id}`, { method: "PUT" });
    const cookie = device(first);
    expect(cookie).toContain("ptp_device=");
    await h.anonymous(`/public/likes/book/${live.id}`, { method: "PUT", headers: { cookie } });
    const state = await json(
      await h.anonymous(`/public/likes/book/${live.id}`, { headers: { cookie } }),
    );
    expect(state).toEqual({ likes: 1, liked: true });
    const other = await json(await h.anonymous(`/public/likes/book/${live.id}`));
    expect(other).toEqual({ likes: 1, liked: false });
  });

  it("lets a device take its heart back, and stores only a hash", async () => {
    const { live } = await seed();
    const cookie = device(await h.anonymous(`/public/likes/book/${live.id}`, { method: "PUT" }));
    const after = await json(
      await h.anonymous(`/public/likes/book/${live.id}`, { method: "DELETE", headers: { cookie } }),
    );
    expect(after.likes).toBe(0);
    await h.anonymous(`/public/likes/book/${live.id}`, { method: "PUT", headers: { cookie } });
    const { sql } = await import("drizzle-orm");
    const rows = await h.db.execute<{ device_hash: string }>(sql`select device_hash from likes`);
    expect(rows[0]?.device_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(cookie).not.toContain(rows[0]!.device_hash);
  });

  it("will not take a heart for something unpublished", async () => {
    const { hidden } = await seed();
    const res = await h.anonymous(`/public/likes/book/${hidden.id}`, { method: "PUT" });
    expect(res.status).toBe(404);
  });
});
