import Dexie, { type Table } from "dexie";

/** The copy of a chapter kept on this device. It is written before anything is sent anywhere. */
export interface Draft {
  id: string;
  title: string;
  content: unknown;
  contentText: string;
  /** Other fields that travel with the text (a poem's genre and look). */
  extra?: Record<string, unknown>;
  /** The server version this draft was last in step with. */
  baseVersion: number;
  /** True while there are words here the server does not have. */
  dirty: boolean;
  /** Counts edits, so a finished save can tell whether newer typing arrived meanwhile. */
  rev: number;
  localUpdatedAt: number;
}

export interface Backup extends Omit<Draft, "dirty" | "rev"> {
  key?: number;
  savedAt: number;
}

export interface DraftStore {
  get(id: string): Promise<Draft | undefined>;
  put(draft: Draft): Promise<void>;
  /** Keeps a copy that is never overwritten, for when the author picks the other version. */
  backup(draft: Draft): Promise<void>;
  backups(id: string): Promise<Backup[]>;
}

class StudioDb extends Dexie {
  drafts!: Table<Draft, string>;
  backupsTable!: Table<Backup, number>;
  constructor(name: string) {
    super(name);
    this.version(1).stores({ drafts: "id", backupsTable: "++key, id" });
  }
}

export function createDraftStore(name = "pen-to-paper"): DraftStore {
  const db = new StudioDb(name);
  return {
    get: (id) => db.drafts.get(id),
    put: async (draft) => {
      await db.drafts.put(draft);
    },
    backup: async (draft) => {
      const { dirty, rev, ...rest } = draft;
      void dirty;
      void rev;
      await db.backupsTable.add({ ...rest, savedAt: Date.now() });
    },
    backups: (id) => db.backupsTable.where("id").equals(id).toArray(),
  };
}
