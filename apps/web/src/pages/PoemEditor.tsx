import { HoldToConfirm, PillTabs } from "@ptp/ui/motion";
import { POEM_GENRES, type PoemGenre } from "@ptp/shared";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { createDraftStore, type Draft, type DraftStore } from "../editor/draftStore";
import { createRemote, fetchDoc, SignInRequiredError } from "../editor/remote";
import { SaveStatus } from "../editor/SaveStatus";
import {
  createSyncEngine,
  type EditFields,
  type Remote,
  type RemoteChapter,
  type SyncEngine,
  type SyncStatus,
} from "../editor/syncEngine";
import { AestheticsPanel } from "../features/poetry/AestheticsPanel";
import { normaliseAesthetic, type Aesthetic } from "../features/poetry/aesthetic";
import { GENRES } from "../features/poetry/genres";
import { PoemCanvas } from "../features/poetry/PoemCanvas";
import { BTN, FIELD } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";

let sharedStore: DraftStore | undefined;
const defaultStore = () => (sharedStore ??= createDraftStore());

interface Props {
  store?: DraftStore;
  remote?: Remote;
  syncDelayMs?: number;
}
type Phase = "loading" | "ready" | "signin" | "error";

const textOf = (d: { content: unknown; contentText: string }) =>
  d.content && typeof d.content === "object" && "text" in d.content
    ? String((d.content as { text: unknown }).text)
    : d.contentText;

export function PoemEditor(props: Props) {
  const { id = "" } = useParams();
  return <PoemEditing key={id} id={id} {...props} />;
}

function PoemEditing({ id, store, remote, syncDelayMs }: Props & { id: string }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [genre, setGenre] = useState<PoemGenre>("emotional");
  const [look, setLook] = useState<Aesthetic>(() => normaliseAesthetic(null));
  const [status, setStatus] = useState<SyncStatus>("saved");
  const [conflict, setConflict] = useState<RemoteChapter>();
  const [published, setPublished] = useState(false);
  const [tab, setTab] = useState<"write" | "look">("write");
  const engine = useRef<SyncEngine>(undefined);
  const latest = useRef<EditFields>({ title: "", content: null, contentText: "" });

  usePageMeta({ title: `${title || "Poem"} | Pen to Paper`, noindex: true });

  function apply(d: Pick<Draft, "title" | "content" | "contentText" | "extra">) {
    const t = textOf(d);
    const g = POEM_GENRES.find((x) => x === d.extra?.genre) ?? "emotional";
    const a = normaliseAesthetic(d.extra?.aesthetic);
    const live = d.extra?.status === "published" && d.extra?.visibility === "public";
    latest.current = {
      title: d.title,
      content: { text: t },
      contentText: t,
      extra: {
        genre: g,
        aesthetic: a,
        ...(d.extra?.status ? { status: d.extra.status, visibility: d.extra.visibility } : {}),
      },
    };
    setPublished(live);
    setTitle(d.title);
    setText(t);
    setGenre(g);
    setLook(a);
  }

  useEffect(() => {
    const e = createSyncEngine({
      id,
      store: store ?? defaultStore(),
      remote: remote ?? createRemote("poems"),
      syncDelayMs,
    });
    engine.current = e;
    let cancelled = false;
    const off = e.onStatus((s) => {
      setStatus(s);
      setConflict(e.conflict());
    });
    e.open(() => fetchDoc("poems", id))
      .then((d) => {
        if (cancelled) return;
        apply(d);
        setStatus(e.status());
        setPhase("ready");
        if (d.dirty) void e.retryNow();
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
      void e.retryNow();
      e.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, store, remote, syncDelayMs]);

  function record(patch: {
    title?: string;
    text?: string;
    genre?: PoemGenre;
    look?: Aesthetic;
    published?: boolean;
  }) {
    const prev = latest.current;
    const extra = {
      ...prev.extra,
      ...(patch.genre && { genre: patch.genre }),
      ...(patch.look && { aesthetic: patch.look }),
      ...(patch.published !== undefined && {
        status: patch.published ? "published" : "draft",
        visibility: patch.published ? "public" : "private",
      }),
    };
    const t = patch.text ?? prev.contentText;
    latest.current = {
      title: patch.title ?? prev.title,
      content: { text: t },
      contentText: t,
      extra,
    };
    void engine.current?.edit(latest.current);
  }

  if (phase === "loading")
    return (
      <p aria-busy="true" className="text-body text-sepia">
        Opening the poem…
      </p>
    );
  if (phase === "signin")
    return (
      <div>
        <h1 className="font-heading text-title font-semibold text-ink">Sign in to write</h1>
        <Link to="/sign-in" className={`${BTN} mt-4`}>
          Sign in
        </Link>
      </div>
    );
  if (phase === "error")
    return <p className="text-body text-sepia">This poem could not be opened.</p>;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <input
          aria-label="Poem title"
          value={title}
          placeholder="Untitled poem"
          onChange={(e) => {
            setTitle(e.target.value);
            record({ title: e.target.value });
          }}
          className="min-w-0 flex-1 bg-transparent font-heading text-title font-semibold text-ink placeholder:text-sepia-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
        />
        <SaveStatus status={status} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {published ? (
          <>
            <p className="text-small text-sepia">Published in the Reading Room.</p>
            <HoldToConfirm
              label="take down"
              onConfirm={() => {
                setPublished(false);
                record({ published: false });
              }}
            />
          </>
        ) : (
          <>
            <p className="text-small text-sepia">Only you can see this poem.</p>
            <HoldToConfirm
              label="publish"
              onConfirm={() => {
                setPublished(true);
                record({ published: true });
              }}
            />
          </>
        )}
      </div>

      {conflict && (
        <div role="alert" className="mb-4 rounded-card border border-sepia-line bg-sepia-wash p-4">
          <p className="text-body text-ink">
            This poem was changed on another device. Nothing has been overwritten.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={BTN} onClick={() => void engine.current?.keepMine()}>
              Keep my version
            </button>
            <button
              type="button"
              className={BTN}
              onClick={async () => {
                const d = await engine.current?.useServer();
                if (d) {
                  apply(d);
                  setConflict(undefined);
                }
              }}
            >
              Use the other version
            </button>
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          ariaLabel="Poem workspace"
          tabs={[
            { id: "write", label: "Write" },
            { id: "look", label: "Look" },
          ]}
          value={tab}
          onChange={(t) => setTab(t as "write" | "look")}
        />
        <Link to="/poems" className={BTN}>
          All poems
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={tab === "look" ? "hidden lg:block" : ""}>
          <fieldset className="mb-3">
            <legend className="mb-1 text-small font-medium text-ink">Genre</legend>
            <div className="flex flex-wrap gap-2">
              {POEM_GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={genre === g}
                  onClick={() => {
                    setGenre(g);
                    record({ genre: g });
                  }}
                  className="rounded-full border border-sepia-line px-3 py-1 text-caption font-medium text-ink aria-pressed:border-transparent"
                  style={
                    genre === g
                      ? { background: GENRES[g].ribbon, color: GENRES[g].onRibbon }
                      : undefined
                  }
                >
                  {GENRES[g].label}
                </button>
              ))}
            </div>
          </fieldset>
          <label htmlFor="poem-text" className="sr-only">
            Poem text
          </label>
          <textarea
            id="poem-text"
            aria-label="Poem text"
            value={text}
            rows={16}
            spellCheck
            placeholder={"Begin with one line.\nA blank line starts a new stanza."}
            onChange={(e) => {
              setText(e.target.value);
              record({ text: e.target.value });
            }}
            className={`${FIELD} resize-y whitespace-pre-wrap font-[family-name:var(--font-read)] text-reading leading-[1.8]`}
          />
          <p className="mt-1 text-caption text-sepia">
            {text.split(/\s+/).filter(Boolean).length} words
          </p>
        </div>

        <div className={tab === "write" ? "hidden lg:block" : ""}>
          <div className="mb-5">
            <PoemCanvas title={title} text={text} aesthetic={look} />
          </div>
          <AestheticsPanel
            value={look}
            onChange={(a) => {
              setLook(a);
              record({ look: a });
            }}
          />
        </div>
      </div>
    </div>
  );
}
