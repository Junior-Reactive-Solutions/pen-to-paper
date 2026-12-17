import { ArrowDown, ArrowUp, PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { motion } from "motion/react";
import { Link } from "react-router";
import { BTN, Empty, Problem } from "../../features/ui";
import { api } from "../../lib/http";
import { useAction } from "../../lib/studio";
import type { BookDetail, SectionSummary } from "../../lib/types";

export function sectionLabel(s: SectionSummary) {
  if (s.kind === "prologue") return "Prologue";
  if (s.kind === "epilogue") return "Epilogue";
  if (s.kind === "interlude") return "Interlude";
  return s.number ? `Chapter ${s.number}` : "Chapter";
}

/** Pure: the order after moving the item at `from` by `delta`, or null if it cannot move. */
export function moved(ids: string[], from: number, delta: number): string[] | null {
  const to = from + delta;
  if (to < 0 || to >= ids.length) return null;
  const next = [...ids];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}

export function Binder({ book }: { book: BookDetail }) {
  const refresh = [["book", book.id], ["books"]] as const;
  const add = useAction(
    (kind: "chapter" | "prologue" | "epilogue") =>
      api(`/studio/books/${book.id}/sections`, { method: "POST", body: { kind } }),
    refresh,
  );
  const order = useAction(
    (ids: string[]) =>
      api(`/studio/books/${book.id}/sections/order`, { method: "POST", body: { ids } }),
    refresh,
  );
  const remove = useAction(
    (id: string) => api(`/studio/sections/${id}`, { method: "DELETE" }),
    [...refresh, ["trash"]],
  );

  const sections = book.sections;
  const ids = sections.map((s) => s.id);
  const hasKind = (k: string) => sections.some((s) => s.kind === k);

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" className={BTN} onClick={() => add.mutate("chapter")}>
          <Icon icon={Plus} />
          Add chapter
        </button>
        {!hasKind("prologue") && (
          <button type="button" className={BTN} onClick={() => add.mutate("prologue")}>
            Add prologue
          </button>
        )}
        {!hasKind("epilogue") && (
          <button type="button" className={BTN} onClick={() => add.mutate("epilogue")}>
            Add epilogue
          </button>
        )}
      </div>
      {(add.isError || order.isError || remove.isError) && (
        <Problem error={add.error ?? order.error ?? remove.error} />
      )}
      {sections.length === 0 ? (
        <Empty title="No pages yet">Add a chapter to begin. Each one saves as you write.</Empty>
      ) : (
        <ol
          aria-label="Chapters"
          className="divide-y divide-sepia-line rounded-card border border-sepia-line bg-page"
        >
          {sections.map((s, i) => (
            <motion.li key={s.id} layout="position" className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <Link
                  to={`/studio/chapters/${s.id}`}
                  className="block rounded-control focus-visible:outline-2 focus-visible:outline-ink"
                >
                  <span className="text-caption uppercase tracking-wide text-sepia">
                    {sectionLabel(s)}
                  </span>
                  <span className="block truncate font-heading text-heading text-ink">
                    {s.title || "Untitled"}
                  </span>
                </Link>
                <span className="text-caption text-sepia">
                  {s.wordCount.toLocaleString()} words ·{" "}
                  {s.status === "finished" ? "Finished" : "Draft"}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Link
                  to={`/studio/chapters/${s.id}`}
                  aria-label={`Write ${s.title || sectionLabel(s)}`}
                  className={BTN}
                >
                  <Icon icon={PencilSimple} />
                </Link>
                <button
                  type="button"
                  aria-label={`Move ${s.title || sectionLabel(s)} up`}
                  disabled={i === 0 || order.isPending}
                  onClick={() => order.mutate(moved(ids, i, -1)!)}
                  className={BTN}
                >
                  <Icon icon={ArrowUp} />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${s.title || sectionLabel(s)} down`}
                  disabled={i === sections.length - 1 || order.isPending}
                  onClick={() => order.mutate(moved(ids, i, 1)!)}
                  className={BTN}
                >
                  <Icon icon={ArrowDown} />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${s.title || sectionLabel(s)} to trash`}
                  onClick={() => remove.mutate(s.id)}
                  className={BTN}
                >
                  <Icon icon={Trash} />
                </button>
              </div>
            </motion.li>
          ))}
        </ol>
      )}
    </div>
  );
}
