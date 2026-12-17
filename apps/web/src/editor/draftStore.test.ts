import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { createDraftStore, type Draft } from "./draftStore";

const draft = (over: Partial<Draft> = {}): Draft => ({
  id: "c1",
  title: "One",
  content: { type: "doc" },
  contentText: "words",
  baseVersion: 1,
  dirty: true,
  rev: 3,
  localUpdatedAt: 1,
  ...over,
});

describe("draft store (IndexedDB)", () => {
  it("keeps a draft across store instances, like a reload", async () => {
    const name = `t-${Math.random()}`;
    await createDraftStore(name).put(draft());
    const reopened = await createDraftStore(name).get("c1");
    expect(reopened).toMatchObject({ contentText: "words", dirty: true, rev: 3 });
  });

  it("returns nothing for an unknown chapter", async () => {
    expect(await createDraftStore(`t-${Math.random()}`).get("nope")).toBeUndefined();
  });

  it("overwrites by id", async () => {
    const store = createDraftStore(`t-${Math.random()}`);
    await store.put(draft());
    await store.put(draft({ contentText: "more words", rev: 4 }));
    expect((await store.get("c1"))!.contentText).toBe("more words");
  });

  it("keeps backups separately and never overwrites them", async () => {
    const store = createDraftStore(`t-${Math.random()}`);
    await store.backup(draft({ contentText: "first" }));
    await store.backup(draft({ contentText: "second" }));
    await store.put(draft({ contentText: "current" }));
    const saved = await store.backups("c1");
    expect(saved.map((b) => b.contentText)).toEqual(["first", "second"]);
  });
});
