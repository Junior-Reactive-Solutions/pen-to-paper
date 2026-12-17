import type { Draft } from "./draftStore";
import type { PushResult, Remote, RemoteChapter } from "./syncEngine";

export class SignInRequiredError extends Error {
  constructor() {
    super("Please sign in.");
    this.name = "SignInRequiredError";
  }
}

export type DocKind = "sections" | "poems";

interface ApiSection {
  id: string;
  bookId?: string;
  title: string;
  content: unknown;
  contentText: string;
  version: number;
  genre?: string;
  aesthetic?: unknown;
  status?: string;
  visibility?: string;
}

const toRemote = (s: ApiSection): RemoteChapter => ({
  extra: s.genre
    ? { genre: s.genre, aesthetic: s.aesthetic ?? null, status: s.status, visibility: s.visibility }
    : undefined,
  id: s.id,
  bookId: s.bookId,
  title: s.title,
  content: s.content,
  contentText: s.contentText,
  version: s.version,
});

export async function fetchDoc(
  kind: DocKind,
  id: string,
  signal?: AbortSignal,
): Promise<RemoteChapter> {
  const res = await fetch(`/api/studio/${kind}/${id}`, { signal });
  if (res.status === 401 || res.status === 503) throw new SignInRequiredError();
  if (!res.ok) throw new Error("Could not open it.");
  return toRemote((await res.json()) as ApiSection);
}

/** Sends a draft to the API. Every failure is reported as a result, never thrown, so the engine can react. */
export const fetchChapter = (id: string, signal?: AbortSignal) => fetchDoc("sections", id, signal);

export function createRemote(kind: DocKind = "sections"): Remote {
  return {
    async push(id: string, draft: Draft, baseVersion: number): Promise<PushResult> {
      let res: Response;
      try {
        res = await fetch(`/api/studio/${kind}/${id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            version: baseVersion,
            title: draft.title,
            content: draft.content,
            contentText: draft.contentText,
            ...draft.extra,
          }),
          keepalive: JSON.stringify(draft.content ?? "").length < 60_000,
        });
      } catch {
        return { kind: "offline" };
      }
      if (res.ok) return { kind: "ok", chapter: toRemote((await res.json()) as ApiSection) };
      if (res.status === 409) {
        const body = (await res.json().catch(() => null)) as { current?: ApiSection } | null;
        if (body?.current) return { kind: "conflict", current: toRemote(body.current) };
        return { kind: "error" };
      }
      if (res.status === 401 || res.status === 503) return { kind: "unauthorized" };
      return { kind: "error" };
    },
  };
}
