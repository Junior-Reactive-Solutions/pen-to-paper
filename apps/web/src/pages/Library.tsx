import { Plus } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { SkeletonBlock } from "@ptp/ui/motion";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Cover } from "../features/Cover";
import { BTN_PRIMARY, Empty, FIELD, PageTitle, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { api } from "../lib/http";
import { useAction, useBooks } from "../lib/studio";
import type { Book } from "../lib/types";

export function Library() {
  usePageMeta({ title: "Library | Pen to Paper", noindex: true });
  const books = useBooks();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const create = useAction(
    (t: string) => api<Book>("/studio/books", { method: "POST", body: { title: t } }),
    [["books"]],
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    const book = await create.mutateAsync(t);
    setTitle("");
    navigate(`/library/${book.id}`);
  }

  return (
    <section>
      <PageTitle>Library</PageTitle>
      <form onSubmit={submit} className="mb-8 flex max-w-xl gap-2">
        <label className="sr-only" htmlFor="new-book">
          Title of the new book
        </label>
        <input
          id="new-book"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title of a new book"
          maxLength={200}
          className={FIELD}
        />
        <button type="submit" disabled={!title.trim() || create.isPending} className={BTN_PRIMARY}>
          <Icon icon={Plus} />
          Start book
        </button>
      </form>
      {create.isError && <Problem error={create.error} />}

      {books.isPending && (
        <div aria-busy="true" className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {[0, 1, 2].map((i) => (
            <SkeletonBlock key={i} className="aspect-[2/3] w-full" />
          ))}
        </div>
      )}
      {books.isError && <Problem error={books.error} />}
      {books.data && books.data.length === 0 && (
        <Empty title="The shelf is bare">
          Name your first book above and it will stand here, cover out.
        </Empty>
      )}
      {books.data && books.data.length > 0 && (
        <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {books.data.map((b) => (
            <li key={b.id} className="@container">
              <Link
                to={`/library/${b.id}`}
                className="group block rounded-[4px] transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <Cover title={b.title} subtitle={b.subtitle} style={b.coverStyle} />
                <p className="mt-3 truncate font-heading text-body font-semibold text-ink">
                  {b.title || "Untitled"}
                </p>
                <p className="text-caption text-sepia">
                  {b.chapterCount ?? 0} {b.chapterCount === 1 ? "chapter" : "chapters"} ·{" "}
                  {b.wordCount.toLocaleString()} words
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
