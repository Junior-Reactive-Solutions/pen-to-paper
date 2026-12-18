import { HoldToConfirm } from "@ptp/ui/motion";
import { useState } from "react";
import { Link } from "react-router";
import { BTN, BTN_PRIMARY, FIELD, Problem } from "../../features/ui";
import { formatPrice } from "../../lib/public";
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
  const [price, setPrice] = useState(book.priceCents ? String(book.priceCents) : "");
  const setPricing = useAction(
    (amount: number | null) =>
      api(`/studio/books/${book.id}`, {
        method: "PATCH",
        body: { priceCents: amount, currency: amount ? "UGX" : null },
      }),
    refresh,
  );
  const setFree = useAction(
    ({ id, version, free }: { id: string; version: number; free: boolean }) =>
      api(`/studio/sections/${id}`, { method: "PATCH", body: { version, isFreePreview: free } }),
    refresh,
  );
  const amount = Number(price.replace(/[^\d]/g, ""));
  const priceOk = amount >= 500 && amount <= 5_000_000;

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

      <section aria-labelledby="pub-price">
        <h2 id="pub-price" className="font-heading text-heading italic text-ink">
          Price
        </h2>
        <p className="mt-1 text-body text-sepia">
          {book.priceCents
            ? `Readers pay ${formatPrice(book.priceCents, book.currency ?? "UGX")} once, by MTN MoMo or Airtel Money, to read past the free chapters.`
            : "This book is free to read. Set a price to sell the full book and keep some chapters as a free preview."}
        </p>
        <form
          className="mt-3 flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (priceOk) setPricing.mutate(amount);
          }}
        >
          <label className="text-small font-medium text-sepia">
            Price in Uganda shillings
            <input
              inputMode="numeric"
              placeholder="5000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className={`mt-1.5 w-40 ${FIELD}`}
            />
          </label>
          <button type="submit" disabled={!priceOk || setPricing.isPending} className={BTN_PRIMARY}>
            {book.priceCents ? "Change price" : "Set price"}
          </button>
          {book.priceCents ? (
            <button
              type="button"
              className={BTN}
              onClick={() => {
                setPrice("");
                setPricing.mutate(null);
              }}
            >
              Make it free
            </button>
          ) : null}
        </form>
        {price && !priceOk && (
          <p className="mt-2 text-small text-sepia">Between UGX 500 and UGX 5,000,000.</p>
        )}
        {setPricing.isError && <Problem error={setPricing.error} />}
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
                  {book.priceCents ? (
                    <label className="flex items-center gap-2 text-small text-sepia">
                      <input
                        type="checkbox"
                        checked={s.isFreePreview ?? true}
                        disabled={setFree.isPending}
                        onChange={(e) =>
                          setFree.mutate({ id: s.id, version: s.version, free: e.target.checked })
                        }
                        className="size-4 accent-[var(--ink)]"
                      />
                      Free
                      <span className="sr-only"> preview: {s.title || sectionLabel(s)}</span>
                    </label>
                  ) : null}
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
