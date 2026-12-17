import type { Draft, DraftStore } from "./draftStore";

export interface RemoteChapter {
  /** The book this chapter belongs to, when the server says so. */
  bookId?: string;
  id: string;
  title: string;
  content: unknown;
  contentText: string;
  /** Other fields that travel with the text, such as a poem's genre and look. */
  extra?: Record<string, unknown>;
  version: number;
}

export type PushResult =
  | { kind: "ok"; chapter: RemoteChapter }
  | { kind: "conflict"; current: RemoteChapter }
  | { kind: "offline" }
  | { kind: "unauthorized" }
  | { kind: "error" };

export interface Remote {
  push(id: string, draft: Draft, baseVersion: number): Promise<PushResult>;
}

export type SyncStatus = "saved" | "saving" | "offline" | "conflict" | "signin" | "error";

export interface EditFields {
  title: string;
  content: unknown;
  contentText: string;
  extra?: Record<string, unknown>;
}

export interface SyncEngine {
  /** Starts from a server copy, discarding nothing that is unsynced. */
  adopt(remote: RemoteChapter): Promise<Draft>;
  /** Opens the chapter: unsynced local words win; otherwise the server copy; offline falls back to local. */
  open(fetchRemote: () => Promise<RemoteChapter>): Promise<Draft>;
  /** Records an edit on this device at once, then schedules a sync. */
  edit(fields: EditFields): Promise<void>;
  retryNow(): Promise<void>;
  keepMine(): Promise<void>;
  useServer(): Promise<Draft>;
  status(): SyncStatus;
  conflict(): RemoteChapter | undefined;
  onStatus(listener: (s: SyncStatus) => void): () => void;
  dispose(): void;
}

interface Options {
  id: string;
  store: DraftStore;
  remote: Remote;
  /** How long after the last edit before sending. The brief asks for within 2 s. */
  syncDelayMs?: number;
}

const RETRY_BASE_MS = 2000;
const RETRY_MAX_MS = 30_000;

export function createSyncEngine({ id, store, remote, syncDelayMs = 1500 }: Options): SyncEngine {
  let current: Draft | undefined;
  let status: SyncStatus = "saved";
  let conflictCopy: RemoteChapter | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inflight = false;
  let failures = 0;
  const listeners = new Set<(s: SyncStatus) => void>();

  function setStatus(next: SyncStatus) {
    if (next === status) return;
    status = next;
    listeners.forEach((l) => l(next));
  }

  function schedule(ms: number) {
    clearTimeout(timer);
    timer = setTimeout(() => void sync(), ms);
  }

  async function persist() {
    if (current) await store.put({ ...current });
  }

  function clean(remoteCopy: RemoteChapter): Draft {
    return {
      id,
      title: remoteCopy.title,
      content: remoteCopy.content,
      contentText: remoteCopy.contentText,
      extra: remoteCopy.extra,
      baseVersion: remoteCopy.version,
      dirty: false,
      rev: 0,
      localUpdatedAt: Date.now(),
    };
  }

  async function sync(): Promise<void> {
    clearTimeout(timer);
    if (!current || !current.dirty || conflictCopy) return;
    if (inflight) return; // the running save schedules the next one if needed
    inflight = true;
    const sent = { ...current };
    setStatus("saving");
    let result: PushResult;
    try {
      result = await remote.push(id, sent, sent.baseVersion);
    } catch {
      result = { kind: "offline" };
    }
    inflight = false;
    if (!current) return;

    switch (result.kind) {
      case "ok": {
        failures = 0;
        const newer = current.rev !== sent.rev;
        current = { ...current, baseVersion: result.chapter.version, dirty: newer };
        await persist();
        if (newer) {
          setStatus("saving");
          schedule(syncDelayMs);
        } else setStatus("saved");
        return;
      }
      case "conflict":
        conflictCopy = result.current;
        setStatus("conflict");
        return;
      case "unauthorized":
        setStatus("signin");
        return;
      default: {
        setStatus(result.kind === "offline" ? "offline" : "error");
        const wait = Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** failures);
        failures += 1;
        schedule(wait);
      }
    }
  }

  return {
    async adopt(remoteCopy) {
      current = clean(remoteCopy);
      await persist();
      setStatus("saved");
      return current;
    },

    async open(fetchRemote) {
      const local = await store.get(id);
      if (local?.dirty) {
        current = local;
        setStatus("saving");
        return local;
      }
      try {
        const fresh = await fetchRemote();
        return await this.adopt(fresh);
      } catch (err) {
        if (local) {
          current = local;
          setStatus("offline");
          return local;
        }
        throw err;
      }
    },

    async edit(fields) {
      if (!current) throw new Error("Open the chapter before editing it.");
      current = {
        ...current,
        ...fields,
        dirty: true,
        rev: current.rev + 1,
        localUpdatedAt: Date.now(),
      };
      await persist();
      if (!conflictCopy) {
        setStatus("saving");
        schedule(syncDelayMs);
      }
    },

    async retryNow() {
      failures = 0;
      await sync();
    },

    async keepMine() {
      if (!current || !conflictCopy) return;
      current = { ...current, baseVersion: conflictCopy.version, dirty: true };
      conflictCopy = undefined;
      await persist();
      await sync();
    },

    async useServer() {
      if (!current || !conflictCopy) throw new Error("There is no other version to use.");
      await store.backup(current);
      current = clean(conflictCopy);
      conflictCopy = undefined;
      await persist();
      setStatus("saved");
      return current;
    },

    status: () => status,
    conflict: () => conflictCopy,
    onStatus(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      clearTimeout(timer);
      listeners.clear();
    },
  };
}
