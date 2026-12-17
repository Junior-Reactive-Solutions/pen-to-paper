import { PillTabs } from "@ptp/ui/motion";
import { useState } from "react";
import { NOTE_KINDS, type NoteKind } from "@ptp/shared";
import { autosaveText, useAutosave } from "../../features/useAutosave";
import { FIELD, Problem } from "../../features/ui";
import { api } from "../../lib/http";
import { useAction, useNotes } from "../../lib/studio";

const LABEL: Record<NoteKind, string> = {
  plot: "Plot",
  summary: "Summary",
  characters: "Characters",
  world: "World",
  research: "Research",
};
const HINT: Record<NoteKind, string> = {
  plot: "The shape of the story: beginning, turns, ending.",
  summary: "The book in a paragraph, for yourself.",
  characters: "Who they are, what they want, how they speak.",
  world: "Places, rules, history.",
  research: "Facts, links and sources to check.",
};

function NoteEditor({
  bookId,
  kind,
  initial,
}: {
  bookId: string;
  kind: NoteKind;
  initial: string;
}) {
  const [text, setText] = useState(initial);
  const save = useAction(
    (body: string) =>
      api(`/studio/books/${bookId}/notes/${kind}`, { method: "PUT", body: { body } }),
    [["notes", bookId]],
  );
  const auto = useAutosave(text, (v) => save.mutateAsync(v), 600);
  return (
    <div>
      <label htmlFor={`note-${kind}`} className="text-small text-sepia">
        {HINT[kind]}
      </label>
      <textarea
        id={`note-${kind}`}
        aria-label={`${LABEL[kind]} notes`}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={14}
        className={`${FIELD} mt-2 resize-y font-[family-name:var(--font-read)] leading-relaxed`}
      />
      <p role="status" className="mt-1 min-h-4 text-caption text-sepia">
        {autosaveText(auto.state)}
      </p>
    </div>
  );
}

export function Notes({ bookId }: { bookId: string }) {
  const notes = useNotes(bookId);
  const [kind, setKind] = useState<NoteKind>("plot");
  if (notes.isPending)
    return (
      <p aria-busy="true" className="text-body text-sepia">
        Opening your notes…
      </p>
    );
  if (notes.isError) return <Problem error={notes.error} />;
  return (
    <div>
      <PillTabs
        ariaLabel="Kinds of note"
        tabs={NOTE_KINDS.map((k) => ({ id: k, label: LABEL[k] }))}
        value={kind}
        onChange={(id) => setKind(id as NoteKind)}
      />
      <div className="mt-4">
        <NoteEditor
          key={kind}
          bookId={bookId}
          kind={kind}
          initial={notes.data.find((n) => n.kind === kind)?.body ?? ""}
        />
      </div>
    </div>
  );
}
