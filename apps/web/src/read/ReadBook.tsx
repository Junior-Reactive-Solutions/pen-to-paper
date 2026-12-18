import { BookOpenText, LockSimple } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { Link, useParams } from "react-router";
import { Cover } from "../features/Cover";
import { BTN, BTN_PRIMARY, Empty, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { ApiError } from "../lib/http";
import { formatPrice, usePublicBook, type PublicChapterRow } from "../lib/public";
import { sectionLabel } from "../pages/book/Binder";
import { LikeButton } from "./LikeButton";
import { Paywall } from "./Paywall";
import { readProgress } from "./reader";

export const chapterName = (c: PublicChapterRow) =>
  sectionLabel({ ...c, position: 0, synopsis: "", status: "published", version: 1 });

export function ReadBook() {
  const { slug = "" } = useParams();
  const book = usePublicBook(slug);
  usePageMeta({ title: `${book.data?.title ?? "Book"} | Pen to Paper` });

  if (book.isPending)
    return (
      <p aria-busy="true" className="text-body text-sepia">
        Opening the book…
      </p>
    );
  if (book.isError || !book.data) {
    const missing = book.error instanceof ApiError && book.error.status === 404;
    return missing ? (
      <Empty title="This book is not on the shelf">
        It may not be published yet.{" "}
        <Link to="/read" className="underline">
          Back to the Reading Room
        </Link>
      </Empty>
    ) : (
      <Problem error={book.error} />
    );
  }
  const b = book.data;
  const resume = readProgress(b.slug);
  const resumeAt = resume && b.chapters.find((c) => c.id === resume.chapterId);
  const start = resumeAt ?? b.chapters[0];

  return (
    <article className="grid gap-8 md:grid-cols-[14rem_1fr]">
      <div>
        <div className="@container w-44 md:w-full">
          <Cover title={b.title} subtitle={b.subtitle} style={b.coverStyle} />
        </div>
      </div>
      <div>
        <h1 className="font-heading text-display font-semibold italic tracking-tight text-ink">
          {b.title}
        </h1>
        {b.subtitle && <p className="mt-1 text-heading text-sepia">{b.subtitle}</p>}
        <p className="mt-2 text-small text-sepia">
          {[
            b.genre,
            `${b.wordCount.toLocaleString()} words`,
            b.priceCents
              ? b.owned
                ? "Unlocked"
                : formatPrice(b.priceCents, b.currency ?? "UGX")
              : "Free to read",
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {b.blurb && (
          <p className="mt-5 max-w-prose whitespace-pre-line text-body text-ink">{b.blurb}</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {start && (
            <Link to={`/read/n/${b.slug}/${start.id}`} className={BTN_PRIMARY}>
              {resumeAt ? "Continue reading" : "Start reading"}
            </Link>
          )}
          {start && (
            <Link to={`/read/n/${b.slug}/${start.id}/pages`} className={BTN}>
              <Icon icon={BookOpenText} />
              Book view
            </Link>
          )}
          <LikeButton type="book" id={b.id} title={b.title} />
          <button
            type="button"
            className={BTN}
            onClick={() => {
              const url = window.location.href;
              if (navigator.share)
                void navigator.share({ title: b.title, url }).catch(() => undefined);
              else void navigator.clipboard?.writeText(url);
            }}
          >
            Share
          </button>
        </div>

        <h2 className="mt-10 font-heading text-heading italic text-ink">Chapters</h2>
        {b.chapters.length === 0 ? (
          <p className="mt-2 text-body text-sepia">The first chapter is on its way.</p>
        ) : (
          <ol className="mt-3 divide-y divide-sepia-line rounded-card border border-sepia-line bg-page">
            {b.chapters.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/read/n/${b.slug}/${c.id}`}
                  className="flex items-baseline gap-3 p-3 hover:bg-sepia-wash focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink"
                >
                  <span className="w-24 shrink-0 text-small text-sepia">{chapterName(c)}</span>
                  <span className="min-w-0 flex-1 truncate text-body text-ink">{c.title}</span>
                  {c.locked ? (
                    <span className="flex items-center gap-1 text-small text-sepia">
                      <Icon icon={LockSimple} size="sm" />
                      <span className="sr-only">Locked</span>
                    </span>
                  ) : (
                    <span className="text-small text-sepia">{c.wordCount.toLocaleString()} w</span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        )}
        {b.priceCents && !b.owned && b.chapters.some((c) => c.locked) ? (
          <div className="mt-8">
            <Paywall
              bookId={b.id}
              title={b.title}
              priceCents={b.priceCents}
              currency={b.currency ?? "UGX"}
              compact
            />
          </div>
        ) : null}
      </div>
    </article>
  );
}
