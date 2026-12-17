import { useState } from "react";
import { Link } from "react-router";
import { autosaveText, useAutosave } from "../../features/useAutosave";
import { Empty, FIELD } from "../../features/ui";
import { api } from "../../lib/http";
import { useAction } from "../../lib/studio";
import type { BookDetail, SectionSummary } from "../../lib/types";
import { sectionLabel } from "./Binder";

function Card({ section, bookId }: { section: SectionSummary; bookId: string }) {
  const [text, setText] = useState(section.synopsis);
  // The version is only needed to satisfy the server; a stale one is retried once with the fresh copy.
  const save = useAction(
    async (synopsis: string) => {
      const fresh = await api<{ version: number }>(`/studio/sections/${section.id}`);
      return api(`/studio/sections/${section.id}`, {
        method: "PATCH",
        body: { version: fresh.version, synopsis },
      });
    },
    [["book", bookId]],
  );
  const auto = useAutosave(text, (v) => save.mutateAsync(v));
  const label = `Synopsis of ${section.title || sectionLabel(section)}`;
  return (
    <li className="flex flex-col rounded-card border border-sepia-line bg-page p-4 shadow-card">
      <Link
        to={`/studio/chapters/${section.id}`}
        className="text-caption uppercase tracking-wide text-sepia hover:text-ink"
      >
        {sectionLabel(section)}
      </Link>
      <p className="mb-2 font-heading text-heading text-ink">{section.title || "Untitled"}</p>
      <textarea
        aria-label={label}
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={4}
        maxLength={2000}
        placeholder="What happens here, in a line or two"
        className={`${FIELD} resize-y text-small`}
      />
      <p role="status" className="mt-1 min-h-4 text-caption text-sepia">
        {autosaveText(auto.state)}
      </p>
    </li>
  );
}

/** The corkboard: one card per chapter with its synopsis. */
export function Outline({ book }: { book: BookDetail }) {
  if (book.sections.length === 0)
    return (
      <Empty title="Nothing to pin yet">
        Add chapters first, then sketch what happens in each.
      </Empty>
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {book.sections.map((s) => (
        <Card key={s.id} section={s} bookId={book.id} />
      ))}
    </ul>
  );
}
