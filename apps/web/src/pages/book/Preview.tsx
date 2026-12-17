import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { useEffect, useMemo, useState } from "react";
import { paginate } from "../../features/paginate";
import { BTN, Empty, Problem } from "../../features/ui";
import { useManuscript } from "../../lib/studio";

/** The book as a reader would see it: one page at a time, chapters opening with a drop cap. */
export function Preview({ bookId }: { bookId: string }) {
  const m = useManuscript(bookId);
  const pages = useMemo(() => (m.data ? paginate(m.data.sections) : []), [m.data]);
  const [i, setI] = useState(0);
  const last = Math.max(0, pages.length - 1);
  const at = Math.min(i, last);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") setI((n) => Math.min(n + 1, last));
      if (e.key === "ArrowLeft") setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [last]);

  if (m.isPending)
    return (
      <p aria-busy="true" className="text-body text-sepia">
        Setting the type…
      </p>
    );
  if (m.isError) return <Problem error={m.error} />;
  if (pages.length === 0)
    return (
      <Empty title="Nothing to preview">
        Write a few words and your book appears here as a reader would see it.
      </Empty>
    );
  const page = pages[at]!;

  return (
    <div>
      <article
        aria-label={`Page ${at + 1} of ${pages.length}`}
        className="mx-auto min-h-[28rem] max-w-xl rounded-[4px] border border-sepia-line bg-paper px-8 py-10 shadow-card"
      >
        {page.opener && (
          <header className="mb-6 text-center">
            <p className="text-caption uppercase tracking-widest text-sepia">{page.opener.label}</p>
            {page.opener.title && (
              <h2 className="mt-1 font-heading text-title italic text-ink">{page.opener.title}</h2>
            )}
          </header>
        )}
        <div className="ptp-prose-static space-y-4 font-[family-name:var(--font-read)] text-reading leading-[1.8] text-ink">
          {page.paragraphs.map((p, n) => (
            <p
              key={n}
              className={
                page.opener && n === 0
                  ? "first-letter:float-left first-letter:mr-2 first-letter:font-heading first-letter:text-[3.2em] first-letter:leading-[0.8]"
                  : ""
              }
            >
              {p}
            </p>
          ))}
        </div>
      </article>
      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          aria-label="Previous page"
          disabled={at === 0}
          onClick={() => setI(at - 1)}
          className={BTN}
        >
          <Icon icon={CaretLeft} />
        </button>
        <span className="text-small text-sepia">
          Page {at + 1} of {pages.length}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={at === last}
          onClick={() => setI(at + 1)}
          className={BTN}
        >
          <Icon icon={CaretRight} />
        </button>
      </div>
    </div>
  );
}
