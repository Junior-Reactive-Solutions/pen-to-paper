import { ArrowCounterClockwise } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { HoldToConfirm } from "@ptp/ui/motion";
import { BTN, Empty, PageTitle, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { api } from "../lib/http";
import { useAction, useTrash } from "../lib/studio";

export function TrashPage() {
  usePageMeta({ title: "Trash | Pen to Paper", noindex: true });
  const trash = useTrash();
  const all = [["trash"], ["books"], ["ideas"], ["book"]] as const;
  const restore = useAction((v: { path: string }) => api(v.path, { method: "POST" }), all);
  const empty = useAction(() => api("/studio/trash/empty", { method: "POST" }), [["trash"]]);

  const items = trash.data
    ? [
        ...trash.data.books.map((b) => ({
          key: b.id,
          kind: "Book",
          title: b.title,
          path: `/studio/books/${b.id}/restore`,
        })),
        ...trash.data.sections.map((s) => ({
          key: s.id,
          kind: "Chapter",
          title: s.title,
          path: `/studio/sections/${s.id}/restore`,
        })),
        ...trash.data.poems.map((p) => ({
          key: p.id,
          kind: "Poem",
          title: p.title,
          path: `/studio/poems/${p.id}/restore`,
        })),
        ...trash.data.ideas.map((i) => ({
          key: i.id,
          kind: "Idea",
          title: i.title,
          path: `/studio/ideas/${i.id}/restore`,
        })),
      ]
    : [];

  return (
    <section>
      <PageTitle>Trash</PageTitle>
      <p className="-mt-3 mb-6 max-w-xl text-body text-sepia">
        Deleted work stays here for 30 days and can come back whole.
      </p>
      {trash.isPending && (
        <p aria-busy="true" className="text-body text-sepia">
          Looking in the bin…
        </p>
      )}
      {trash.isError && <Problem error={trash.error} />}
      {restore.isError && <Problem error={restore.error} />}
      {trash.data && items.length === 0 && <Empty title="Nothing in the trash" />}
      <ul className="divide-y divide-sepia-line rounded-card border border-sepia-line bg-page">
        {items.map((it) => (
          <li key={it.key} className="flex items-center justify-between gap-3 p-3">
            <span className="min-w-0">
              <span className="block text-caption uppercase tracking-wide text-sepia">
                {it.kind}
              </span>
              <span className="block truncate text-body text-ink">{it.title || "Untitled"}</span>
            </span>
            <button
              type="button"
              className={BTN}
              aria-label={`Restore ${it.title || it.kind}`}
              onClick={() => restore.mutate({ path: it.path })}
            >
              <Icon icon={ArrowCounterClockwise} />
              Restore
            </button>
          </li>
        ))}
      </ul>
      {items.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-small text-sepia">Emptying is permanent.</p>
          <HoldToConfirm
            label="empty the trash"
            onConfirm={() => empty.mutate(undefined as never)}
          />
        </div>
      )}
    </section>
  );
}
