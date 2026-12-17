import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Backup, Draft, DraftStore } from "./draftStore";
import {
  createSyncEngine,
  type PushResult,
  type RemoteChapter,
  type SyncEngine,
  type SyncStatus,
} from "./syncEngine";

/** An in-memory store: same contract as the Dexie one, without real timers getting in the way. */
function memoryStore(): DraftStore {
  const drafts = new Map<string, Draft>();
  const saved: Backup[] = [];
  return {
    get: async (id) => (drafts.has(id) ? { ...drafts.get(id)! } : undefined),
    put: async (d) => void drafts.set(d.id, { ...d }),
    backup: async (d) => void saved.push({ ...d, savedAt: Date.now() }),
    backups: async (id) => saved.filter((b) => b.id === id),
  };
}

const serverCopy = (version: number, text = ""): RemoteChapter => ({
  id: "c1",
  title: "One",
  content: { type: "doc" },
  contentText: text,
  version,
});

let store: DraftStore;
let statuses: SyncStatus[];
let push: ReturnType<typeof vi.fn<(...a: unknown[]) => Promise<PushResult>>>;
let engine: SyncEngine;

function make() {
  engine = createSyncEngine({
    id: "c1",
    store,
    remote: { push: push as never },
    syncDelayMs: 1000,
  });
  engine.onStatus((s) => statuses.push(s));
}

beforeEach(async () => {
  vi.useFakeTimers();
  store = memoryStore();
  statuses = [];
  push = vi.fn(async () => ({ kind: "ok", chapter: serverCopy(2, "x") }) as PushResult);
  make();
  await engine.adopt(serverCopy(1));
});
afterEach(() => vi.useRealTimers());

const type = (text: string) =>
  engine.edit({ title: "One", content: { type: "doc", text }, contentText: text });

describe("local first", () => {
  it("writes to the device immediately, before any network call", async () => {
    await type("hello");
    const local = await store.get("c1");
    expect(local).toMatchObject({ contentText: "hello", dirty: true });
    expect(push).not.toHaveBeenCalled();
  });

  it("syncs after the delay and marks the draft clean", async () => {
    await type("hello");
    await vi.advanceTimersByTimeAsync(1100);
    expect(push).toHaveBeenCalledTimes(1);
    expect(await store.get("c1")).toMatchObject({ dirty: false, baseVersion: 2 });
    expect(engine.status()).toBe("saved");
  });

  it("batches a burst of typing into one request", async () => {
    await type("h");
    await type("he");
    await type("hel");
    await vi.advanceTimersByTimeAsync(1100);
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0]![1]).toMatchObject({ contentText: "hel" });
  });
});

describe("no word is lost", () => {
  it("keeps the text through a network failure and retries until it lands", async () => {
    push.mockResolvedValueOnce({ kind: "offline" }).mockResolvedValueOnce({ kind: "offline" });
    await type("my best paragraph");
    await vi.advanceTimersByTimeAsync(1100);
    expect(engine.status()).toBe("offline");
    expect((await store.get("c1"))!.contentText).toBe("my best paragraph");
    await vi.advanceTimersByTimeAsync(2100);
    await vi.advanceTimersByTimeAsync(4100);
    expect(push).toHaveBeenCalledTimes(3);
    expect(engine.status()).toBe("saved");
    expect(await store.get("c1")).toMatchObject({ dirty: false });
  });

  it("retries at once when the connection comes back", async () => {
    push.mockResolvedValueOnce({ kind: "offline" });
    await type("text");
    await vi.advanceTimersByTimeAsync(1100);
    expect(engine.status()).toBe("offline");
    await engine.retryNow();
    expect(engine.status()).toBe("saved");
  });

  it("survives a closed tab: a new engine finds the unsynced text and sends it", async () => {
    await type("typed just before closing");
    // tab closes here, nothing was sent
    const reopened = createSyncEngine({ id: "c1", store, remote: { push: push as never } });
    const draft = await reopened.open(async () => serverCopy(1));
    expect(draft.contentText).toBe("typed just before closing");
    await reopened.retryNow();
    expect(push.mock.calls.at(-1)![1]).toMatchObject({ contentText: "typed just before closing" });
  });

  it("keeps text typed while a save is in flight and sends it next", async () => {
    let release!: (r: PushResult) => void;
    push.mockImplementationOnce(() => new Promise<PushResult>((r) => (release = r)));
    await type("first");
    await vi.advanceTimersByTimeAsync(1100);
    await type("first and more");
    release({ kind: "ok", chapter: serverCopy(2, "first") });
    await vi.advanceTimersByTimeAsync(0);
    expect(await store.get("c1")).toMatchObject({ dirty: true, contentText: "first and more" });
    await vi.advanceTimersByTimeAsync(1100);
    expect(push).toHaveBeenCalledTimes(2);
    expect(push.mock.calls[1]![1]).toMatchObject({ contentText: "first and more" });
  });

  it("does not drop the draft when the author is signed out", async () => {
    push.mockResolvedValueOnce({ kind: "unauthorized" });
    await type("private thoughts");
    await vi.advanceTimersByTimeAsync(1100);
    expect(engine.status()).toBe("signin");
    expect(await store.get("c1")).toMatchObject({ dirty: true, contentText: "private thoughts" });
  });
});

describe("conflicts", () => {
  const conflict = (): PushResult => ({
    kind: "conflict",
    current: serverCopy(5, "from the phone"),
  });

  it("never overwrites either side and reports the other copy", async () => {
    push.mockResolvedValueOnce(conflict());
    await type("from the laptop");
    await vi.advanceTimersByTimeAsync(1100);
    expect(engine.status()).toBe("conflict");
    expect(engine.conflict()?.contentText).toBe("from the phone");
    expect((await store.get("c1"))!.contentText).toBe("from the laptop");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(push).toHaveBeenCalledTimes(1); // no blind retry
  });

  it("keep mine: re-saves my text on top of the server version", async () => {
    push.mockResolvedValueOnce(conflict());
    await type("from the laptop");
    await vi.advanceTimersByTimeAsync(1100);
    await engine.keepMine();
    expect(push.mock.calls[1]![2]).toBe(5);
    expect(push.mock.calls[1]![1]).toMatchObject({ contentText: "from the laptop" });
    expect(engine.status()).toBe("saved");
  });

  it("use theirs: adopts the server text and backs mine up first", async () => {
    push.mockResolvedValueOnce(conflict());
    await type("from the laptop");
    await vi.advanceTimersByTimeAsync(1100);
    const adopted = await engine.useServer();
    expect(adopted.contentText).toBe("from the phone");
    expect(await store.backups("c1")).toHaveLength(1);
    expect((await store.backups("c1"))[0]!.contentText).toBe("from the laptop");
    expect(await store.get("c1")).toMatchObject({ dirty: false, baseVersion: 5 });
  });
});

describe("opening a chapter", () => {
  it("shows the server copy when there is nothing unsynced", async () => {
    const fresh = createSyncEngine({ id: "c9", store, remote: { push: push as never } });
    const draft = await fresh.open(async () => ({ ...serverCopy(3, "server text"), id: "c9" }));
    expect(draft.contentText).toBe("server text");
  });

  it("opens the local copy when the server cannot be reached", async () => {
    await type("offline words");
    const reopened = createSyncEngine({ id: "c1", store, remote: { push: push as never } });
    const draft = await reopened.open(async () => {
      throw new Error("offline");
    });
    expect(draft.contentText).toBe("offline words");
  });
});
