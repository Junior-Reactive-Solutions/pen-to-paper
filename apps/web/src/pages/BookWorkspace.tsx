import { PillTabs } from "@ptp/ui/motion";
import { Link, useParams, useSearchParams } from "react-router";
import { Cover } from "../features/Cover";
import { estimatePages } from "../features/paginate";
import { PageTitle, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { useBook } from "../lib/studio";
import { Binder } from "./book/Binder";
import { Notes } from "./book/Notes";
import { Outline } from "./book/Outline";
import { Preview } from "./book/Preview";
import { BookPublish } from "./book/BookPublish";
import { BookSettings } from "./book/BookSettings";

const TABS = [
  { id: "chapters", label: "Chapters" },
  { id: "outline", label: "Outline" },
  { id: "notes", label: "Notes" },
  { id: "preview", label: "Preview" },
  { id: "publish", label: "Publish" },
  { id: "settings", label: "Settings" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function BookWorkspace() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get("tab"))?.id ?? "chapters") as TabId;
  const book = useBook(id);
  usePageMeta({ title: `${book.data?.title || "Book"} | Pen to Paper`, noindex: true });

  if (book.isPending)
    return (
      <p aria-busy="true" className="text-body text-sepia">
        Opening the book…
      </p>
    );
  if (book.isError || !book.data)
    return <Problem error={book.error ?? new Error("This book could not be opened.")} />;
  const b = book.data;

  return (
    <section>
      <Link to="/library" className="text-small text-sepia hover:text-ink">
        Library
      </Link>
      <div className="mt-2 flex items-end gap-5">
        <div className="w-20 shrink-0 @container sm:w-24">
          <Cover title={b.title} style={b.coverStyle} />
        </div>
        <div className="min-w-0">
          <PageTitle>{b.title || "Untitled"}</PageTitle>
          <p className="-mt-4 mb-6 text-small text-sepia">
            {b.wordCount.toLocaleString()} words · about {estimatePages(b.wordCount)}{" "}
            {estimatePages(b.wordCount) === 1 ? "page" : "pages"} ·{" "}
            {b.status.charAt(0).toUpperCase() + b.status.slice(1)}
          </p>
        </div>
      </div>
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <PillTabs
          ariaLabel="Book sections"
          tabs={TABS}
          value={tab}
          onChange={(next) =>
            setParams(next === "chapters" ? {} : { tab: next }, { replace: true })
          }
        />
      </div>
      <div className="mt-6">
        {tab === "chapters" && <Binder book={b} />}
        {tab === "outline" && <Outline book={b} />}
        {tab === "notes" && <Notes bookId={b.id} />}
        {tab === "preview" && <Preview bookId={b.id} />}
        {tab === "publish" && <BookPublish book={b} />}
        {tab === "settings" && <BookSettings book={b} />}
      </div>
    </section>
  );
}
