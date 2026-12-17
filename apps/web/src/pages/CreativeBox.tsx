import { BookOpen, Feather, Heart, Trash } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { BTN, BTN_PRIMARY, Empty, FIELD, PageTitle, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { api } from "../lib/http";
import { useAction, useIdeas } from "../lib/studio";
import type { Idea } from "../lib/types";

export function CreativeBox() {
  usePageMeta({ title: "Creative Box | Pen to Paper", noindex: true });
  const ideas = useIdeas();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const keep = [["ideas"]] as const;
  const add = useAction(
    (v: { title: string; text: string }) =>
      api("/studio/ideas", { method: "POST", body: { title: v.title, body: { text: v.text } } }),
    keep,
  );
  const fav = useAction(
    (i: Idea) =>
      api(`/studio/ideas/${i.id}`, { method: "PATCH", body: { isFavourite: !i.isFavourite } }),
    keep,
  );
  const remove = useAction(
    (id: string) => api(`/studio/ideas/${id}`, { method: "DELETE" }),
    [...keep, ["trash"]],
  );
  const promote = useAction(
    (v: { id: string; to: "book" | "poem" }) =>
      api<{ id: string }>(`/studio/ideas/${v.id}/promote`, { method: "POST", body: { to: v.to } }),
    [...keep, ["books"]],
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() && !text.trim()) return;
    await add.mutateAsync({ title: title.trim(), text: text.trim() });
    setTitle("");
    setText("");
  }

  return (
    <section>
      <PageTitle>Creative Box</PageTitle>
      <form onSubmit={submit} className="mb-8 max-w-2xl space-y-2">
        <label className="sr-only" htmlFor="idea-title">
          Idea title
        </label>
        <input
          id="idea-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="A title, if it has one"
          className={FIELD}
        />
        <label className="sr-only" htmlFor="idea-text">
          Idea
        </label>
        <textarea
          id="idea-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder="Catch the idea before it leaves"
          className={FIELD}
        />
        <button
          type="submit"
          disabled={add.isPending || (!title.trim() && !text.trim())}
          className={BTN_PRIMARY}
        >
          Keep idea
        </button>
      </form>
      {(add.isError || promote.isError) && <Problem error={add.error ?? promote.error} />}
      {ideas.isPending && (
        <p aria-busy="true" className="text-body text-sepia">
          Opening the box…
        </p>
      )}
      {ideas.isError && <Problem error={ideas.error} />}
      {ideas.data?.length === 0 && (
        <Empty title="The box is empty">
          Ideas, plots and half-sentences wait here until you need them.
        </Empty>
      )}
      <ul className="grid gap-4 sm:grid-cols-2">
        {ideas.data?.map((i) => (
          <li
            key={i.id}
            id={i.id}
            className="flex flex-col rounded-card border border-sepia-line bg-page p-4 shadow-card"
          >
            <p className="font-heading text-heading text-ink">{i.title || "Untitled idea"}</p>
            {i.body?.text && (
              <p className="mt-1 whitespace-pre-wrap text-small text-sepia">{i.body.text}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={i.isFavourite}
                aria-label={`${i.isFavourite ? "Unfavourite" : "Favourite"} ${i.title || "idea"}`}
                onClick={() => fav.mutate(i)}
                className={`${BTN} aria-pressed:bg-sepia-wash`}
              >
                <Icon icon={Heart} weight={i.isFavourite ? "fill" : "regular"} />
              </button>
              <button
                type="button"
                className={BTN}
                onClick={async () =>
                  navigate(`/library/${(await promote.mutateAsync({ id: i.id, to: "book" })).id}`)
                }
              >
                <Icon icon={BookOpen} />
                Make a book
              </button>
              <button
                type="button"
                className={BTN}
                onClick={async () =>
                  navigate(`/poems/${(await promote.mutateAsync({ id: i.id, to: "poem" })).id}`)
                }
              >
                <Icon icon={Feather} />
                Make a poem
              </button>
              <button
                type="button"
                aria-label={`Move ${i.title || "idea"} to trash`}
                onClick={() => remove.mutate(i.id)}
                className={BTN}
              >
                <Icon icon={Trash} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
