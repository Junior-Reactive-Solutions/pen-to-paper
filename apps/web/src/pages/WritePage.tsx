import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { ProgressButton } from "@ptp/ui/motion";
import { Link, useNavigate, useParams } from "react-router";
import { HistorySheet } from "../features/HistorySheet";
import { api } from "../lib/http";
import { createDraftStore, type Draft, type DraftStore } from "../editor/draftStore";
import { createRemote, fetchChapter, SignInRequiredError } from "../editor/remote";
import { SaveStatus } from "../editor/SaveStatus";
import {
  createSyncEngine,
  type EditFields,
  type Remote,
  type RemoteChapter,
  type SyncEngine,
  type SyncStatus,
} from "../editor/syncEngine";
import { usePageMeta } from "../hooks/usePageMeta";

// The editor is the heaviest part of the app, so it loads only when a chapter is opened.
const ManuscriptEditor = lazy(() =>
  import("../editor/ManuscriptEditor").then((m) => ({ default: m.ManuscriptEditor })),
);

let sharedStore: DraftStore | undefined;
const defaultStore = () => (sharedStore ??= createDraftStore());

interface Props {
  store?: DraftStore;
  remote?: Remote;
  syncDelayMs?: number;
}

type Phase = "loading" | "ready" | "signin" | "error";

const BUTTON =
  "rounded-control border border-sepia-line px-3 py-2 text-small font-medium text-ink hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

/** One chapter per mount: a new id remounts, so state never leaks between chapters. */
export function WritePage(props: Props) {
  const { id = "" } = useParams();
  return <WriteChapter key={id} id={id} {...props} />;
}

function WriteChapter({ id, store, remote, syncDelayMs }: Props & { id: string }) {
  const navigate = useNavigate();
  const [bookId, setBookId] = useState<string>();
  const [phase, setPhase] = useState<Phase>("loading");
  const [draft, setDraft] = useState<Draft>();
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<SyncStatus>("saved");
  const [conflict, setConflict] = useState<RemoteChapter>();
  const [editorKey, setEditorKey] = useState(0);
  const engine = useRef<SyncEngine>(undefined);
  const bookRef = useRef<string>(undefined);
  const latest = useRef<EditFields>({ title: "", content: null, contentText: "" });

  usePageMeta({ title: `${title || "Chapter"} | Pen to Paper`, noindex: true });

  useEffect(() => {
    const e = createSyncEngine({
      id,
      store: store ?? defaultStore(),
      remote: remote ?? createRemote(),
      syncDelayMs,
    });
    engine.current = e;
    let cancelled = false;
    const off = e.onStatus((s) => {
      setStatus(s);
      setConflict(e.conflict());
    });
    e.open(async () => {
      const chapter = await fetchChapter(id);
      bookRef.current = chapter.bookId;
      return chapter;
    })
      .then((d) => {
        if (cancelled) return;
        latest.current = { title: d.title, content: d.content, contentText: d.contentText };
        setDraft(d);
        setTitle(d.title);
        setBookId(bookRef.current);
        setStatus(e.status());
        setPhase("ready");
        if (d.dirty) void e.retryNow(); // words left over from an earlier visit go up now
      })
      .catch((err) => {
        if (!cancelled) setPhase(err instanceof SignInRequiredError ? "signin" : "error");
      });
    const online = () => void e.retryNow();
    window.addEventListener("online", online);
    return () => {
      cancelled = true;
      window.removeEventListener("online", online);
      off();
      void e.retryNow(); // do not make the author wait for the timer when she leaves
      e.dispose();
    };
  }, [id, store, remote, syncDelayMs]);

  function record(patch: Partial<EditFields>) {
    latest.current = { ...latest.current, ...patch };
    void engine.current?.edit(latest.current);
  }

  async function switchToOther() {
    const adopted = await engine.current?.useServer();
    if (!adopted) return;
    latest.current = {
      title: adopted.title,
      content: adopted.content,
      contentText: adopted.contentText,
    };
    setDraft(adopted);
    setTitle(adopted.title);
    setConflict(undefined);
    setEditorKey((k) => k + 1);
  }

  async function finish() {
    const e = engine.current;
    await e?.retryNow(); // the words must be on the server before the chapter is marked finished
    if (e?.status() === "conflict") throw new Error("Resolve the conflict first.");
    if (e && e.status() !== "saved") throw new Error("Wait until the chapter is saved.");
    const res = await api<{ next: { id: string } | null }>(`/studio/sections/${id}/finish`, {
      method: "POST",
    });
    navigate(
      res.next ? `/studio/chapters/${res.next.id}` : bookId ? `/library/${bookId}` : "/library",
    );
  }

  if (phase === "loading") {
    return (
      <p aria-busy="true" className="text-body text-sepia">
        Opening the chapter…
      </p>
    );
  }
  if (phase === "signin") {
    return (
      <div>
        <h1 className="font-heading text-title font-semibold text-ink">Sign in to write</h1>
        <p className="mt-2 text-body text-sepia">The studio needs you to sign in first.</p>
        <Link to="/sign-in" className={`${BUTTON} mt-4 inline-block`}>
          Sign in
        </Link>
      </div>
    );
  }
  if (phase === "error" || !draft) {
    return <p className="text-body text-sepia">This chapter could not be opened.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input
          aria-label="Chapter title"
          value={title}
          placeholder="Untitled chapter"
          onChange={(e) => {
            setTitle(e.target.value);
            record({ title: e.target.value });
          }}
          className="min-w-0 flex-1 bg-transparent font-heading text-title font-semibold text-ink placeholder:text-sepia-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        />
        <SaveStatus status={status} />
      </div>

      {conflict && (
        <div role="alert" className="mb-4 rounded-card border border-sepia-line bg-sepia-wash p-4">
          <p className="text-body text-ink">
            This chapter was changed on another device. Nothing has been overwritten.
          </p>
          <p className="mt-1 text-small text-sepia">
            If you use the other version, yours is kept as a backup on this device.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={BUTTON}
              onClick={() => void engine.current?.keepMine()}
            >
              Keep my version
            </button>
            <button type="button" className={BUTTON} onClick={() => void switchToOther()}>
              Use the other version
            </button>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {bookId && (
            <Link to={`/library/${bookId}`} className={BUTTON}>
              Back to the book
            </Link>
          )}
          <HistorySheet sectionId={id} onRestored={() => navigate(0)} />
        </div>
        <ProgressButton
          label="Finish and next chapter"
          workingLabel="Finishing"
          onAction={finish}
        />
      </div>
      <Suspense fallback={<p className="text-body text-sepia">Opening the page…</p>}>
        <ManuscriptEditor
          key={`${id}:${editorKey}`}
          content={draft.content}
          onChange={({ json, text }) => record({ content: json, contentText: text })}
        />
      </Suspense>
    </div>
  );
}
