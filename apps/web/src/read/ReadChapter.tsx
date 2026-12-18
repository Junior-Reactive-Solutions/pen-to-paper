import { BookOpenText, CaretLeft, CaretRight, TextAa } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { PillTabs } from "@ptp/ui/motion";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { RichText } from "../features/RichText";
import { BTN, BTN_PRIMARY, Empty, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { ApiError } from "../lib/http";
import { usePublicBook, usePublicChapter } from "../lib/public";
import { chapterName } from "./ReadBook";
import { Paywall } from "./Paywall";
import {
  loadPrefs,
  readProgress,
  SIZES,
  savePrefs,
  saveProgress,
  scopeOf,
  type ReaderPrefs,
  type ReaderSize,
  type ReaderTheme,
} from "./reader";

const THEMES = [
  { id: "paper", label: "Paper" },
  { id: "sepia", label: "Sepia" },
  { id: "night", label: "Night" },
] as const;

export function ReadChapter() {
  const { slug = "", chapterId = "" } = useParams();
  const book = usePublicBook(slug);
  const chapter = usePublicChapter(slug, chapterId);
  const [prefs, setPrefs] = useState<ReaderPrefs>(loadPrefs);
  const [open, setOpen] = useState(false);
  const page = useRef<HTMLDivElement>(null);
  usePageMeta({
    title: `${chapter.data?.title || "Chapter"} | ${book.data?.title ?? "Pen to Paper"}`,
  });

  const update = (next: ReaderPrefs) => {
    setPrefs(next);
    savePrefs(next);
  };

  // Come back to where the reader stopped, and remember as they scroll.
  useEffect(() => {
    if (!chapter.data) return;
    const saved = readProgress(slug);
    if (saved?.chapterId === chapterId && saved.at > 0.02) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: h * saved.at });
    } else window.scrollTo({ top: 0 });
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        saveProgress(slug, { chapterId, at: h > 0 ? window.scrollY / h : 0 });
      }, 300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [slug, chapterId, chapter.data]);

  if (chapter.isPending || book.isPending)
    return (
      <p aria-busy="true" className="text-body text-sepia">
        Turning to the page…
      </p>
    );
  if (chapter.isError || !chapter.data) {
    const body = chapter.error instanceof ApiError ? chapter.error.body : null;
    if (chapter.error instanceof ApiError && chapter.error.status === 402 && book.data) {
      const price = body as { priceCents?: number; currency?: string } | null;
      const row = book.data.chapters.find((c) => c.id === chapterId);
      return (
        <div className="mx-auto max-w-2xl">
          <p className="text-small text-sepia">
            <Link
              to={`/read/n/${slug}`}
              className="underline decoration-sepia-line underline-offset-4"
            >
              {book.data.title}
            </Link>
            {row ? ` · ${chapterName(row)}` : ""}
          </p>
          <h1 className="mt-1 mb-6 font-heading text-title font-semibold italic text-ink">
            {row?.title || "The next chapter"}
          </h1>
          <Paywall
            bookId={book.data.id}
            title={book.data.title}
            priceCents={price?.priceCents ?? book.data.priceCents ?? 0}
            currency={price?.currency ?? book.data.currency ?? "UGX"}
          />
        </div>
      );
    }
    const missing = chapter.error instanceof ApiError && chapter.error.status === 404;
    return missing ? (
      <Empty title="This chapter is not available">
        It may not be published yet.{" "}
        <Link to={`/read/n/${slug}`} className="underline">
          Back to the book
        </Link>
      </Empty>
    ) : (
      <Problem error={chapter.error} />
    );
  }
  const c = chapter.data;

  return (
    <div
      ref={page}
      data-scope={scopeOf(prefs.theme)}
      data-reader={prefs.theme}
      className={`-mx-5 -mt-4 min-h-dvh px-5 pb-24 pt-6 text-ink ${prefs.theme === "sepia" ? "bg-sepia-wash" : "bg-paper"}`}
    >
      <div className="mx-auto flex max-w-[44rem] items-center justify-between gap-3">
        <Link to={`/read/n/${slug}`} className="text-small text-sepia hover:text-ink">
          {book.data?.title ?? "Book"}
        </Link>
        <div className="flex items-center gap-2">
          <Link to={`/read/n/${slug}/${chapterId}/pages`} className={BTN}>
            <Icon icon={BookOpenText} />
            Book view
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="reader-settings"
            onClick={() => setOpen((o) => !o)}
            className={BTN}
          >
            <Icon icon={TextAa} />
            <span className="max-sm:sr-only">Reading settings</span>
          </button>
        </div>
      </div>

      {open && (
        <div
          id="reader-settings"
          className="mx-auto mt-3 max-w-[44rem] space-y-3 rounded-card border border-sepia-line bg-page p-4"
        >
          <div>
            <p className="mb-1 text-small text-sepia">Page colour</p>
            <PillTabs
              ariaLabel="Page colour"
              tabs={THEMES}
              value={prefs.theme}
              onChange={(v) => update({ ...prefs, theme: v as ReaderTheme })}
            />
          </div>
          <div className="flex items-center gap-2">
            <p className="text-small text-sepia">Text size</p>
            <button
              type="button"
              className={BTN}
              disabled={prefs.size === 0}
              onClick={() => update({ ...prefs, size: (prefs.size - 1) as ReaderSize })}
            >
              Smaller
            </button>
            <button
              type="button"
              className={BTN}
              disabled={prefs.size === 3}
              onClick={() => update({ ...prefs, size: (prefs.size + 1) as ReaderSize })}
            >
              Larger
            </button>
          </div>
        </div>
      )}

      <article className="mx-auto mt-8 max-w-[44rem]">
        <header className="mb-8 text-center">
          <p className="text-caption uppercase tracking-widest text-sepia">{chapterName(c)}</p>
          {c.title && <h1 className="mt-1 font-heading text-title italic text-ink">{c.title}</h1>}
        </header>
        <div
          style={{ fontSize: SIZES[prefs.size] }}
          className="ptp-reader mx-auto max-w-[66ch] space-y-[1.1em] font-[family-name:var(--font-read)] leading-[1.8] text-ink"
        >
          <RichText doc={c.content} fallback={c.contentText} />
        </div>

        <nav aria-label="Chapters" className="mt-12 flex items-center justify-between gap-3">
          {c.previousId ? (
            <Link to={`/read/n/${slug}/${c.previousId}`} className={BTN}>
              <Icon icon={CaretLeft} />
              Previous
            </Link>
          ) : (
            <span />
          )}
          {c.nextId ? (
            <Link to={`/read/n/${slug}/${c.nextId}`} className={BTN_PRIMARY}>
              Next chapter
              <Icon icon={CaretRight} />
            </Link>
          ) : (
            <Link to={`/read/n/${slug}`} className={BTN_PRIMARY}>
              The end, back to the book
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
