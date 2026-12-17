import { HoldToConfirm } from "@ptp/ui/motion";
import { Link } from "react-router";
import { BTN, Problem } from "../../features/ui";
import { api } from "../../lib/http";
import { useAction } from "../../lib/studio";
import type { BookDetail } from "../../lib/types";
import { sectionLabel } from "./Binder";

/** What the public can see: the book itself, then which finished chapters are out. */
export function BookPublish({ book }: { book: BookDetail }) {
  const refresh = [["book", book.id], ["books"]] as const;
  const live = book.status === "published" && book.visibility === "public";
  const setBook = useAction(
    (on: boolean) =>
      api(`/studio/books/${book.id}`, {
        method: "PATCH",
        body: on
          ? { status: "published", visibility: "public" }
          : { status: "revising", visibility: "private" },
      }),
    refresh,
  );
  const setChapter = useAction(
    ({ id, version, on }: { id: string; version: number; on: boolean }) =>
      api(`/studio/sections/${id}`, {
        method: "PATCH",
        body: { version, status: on ? "published" : "finished" },
      }),
    refresh,
  );
  const out = book.sections.filter((s) => s.status === "published").length;

  return (
    <div className="max-w-2xl space-y-8">
      <section aria-labelledby="pub-book">
        <h2 id="pub-book" className="font-heading text-heading italic text-ink">
          {live ? "This book is in the Reading Room" : "This book is private"}
        </h2>
        <p className="mt-1 text-body text-sepia">
          {live
            ? `Readers can find it and read the ${out} chapter${out === 1 ? "" : "s"} you have published.`
            : "Publish the book, then choose which chapters readers can open. Hold the button to confirm."}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <HoldToConfirm
            label={live ? "take down" : "publish book"}
            onConfirm={() => setBook.mutate(!live)}
          />
          {live && (
            <Link to={`/read/n/${book.slug}`} className={BTN}>
              View as a reader
            </Link>
          )}
        </div>
        {setBook.isError && <Problem error={setBook.error} />}
      </section>

      <section aria-labelledby="pub-chapters">
        <h2 id="pub-chapters" className="font-heading text-heading italic text-ink">
          Chapters
        </h2>
        {book.sections.length === 0 ? (
          <p className="mt-1 text-body text-sepia">Add a chapter first.</p>
        ) : (
          <ul className="mt-3 divide-y divide-sepia-line rounded-card border border-sepia-line bg-page">
            {book.sections.map((s) => {
              const on = s.status === "published";
              return (
                <li key={s.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body text-ink">{s.title || sectionLabel(s)}</p>
                    <p className="text-small text-sepia">
                      {sectionLabel(s)} · {s.wordCount.toLocaleString()} words ·{" "}
                      {on ? "Published" : s.status === "finished" ? "Finished" : "Draft"}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={setChapter.isPending}
                    onClick={() => setChapter.mutate({ id: s.id, version: s.version, on: !on })}
                    className={`${BTN} aria-pressed:bg-sepia-wash`}
                  >
                    {on ? "Unpublish" : "Publish"}
                    <span className="sr-only"> {s.title || sectionLabel(s)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {setChapter.isError && <Problem error={setChapter.error} />}
      </section>
    </div>
  );
}
