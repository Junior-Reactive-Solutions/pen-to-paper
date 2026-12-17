import { Plus } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { LiquidHeart, PillTabs, SkeletonBlock } from "@ptp/ui/motion";
import { POEM_GENRES, type PoemGenre } from "@ptp/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { GENRES } from "../features/poetry/genres";
import { PoemCanvas } from "../features/poetry/PoemCanvas";
import { BTN_PRIMARY, Empty, PageTitle, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { api } from "../lib/http";
import { useAction } from "../lib/studio";
import type { Poem } from "../lib/types";

type Filter = PoemGenre | "all";
const TABS = [
  { id: "all", label: "All" },
  ...POEM_GENRES.map((g) => ({ id: g, label: GENRES[g].label, icon: GENRES[g].icon })),
];

export function Poems() {
  usePageMeta({ title: "Poems | Pen to Paper", noindex: true });
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>("all");
  const poems = useQuery({ queryKey: ["poems"], queryFn: () => api<Poem[]>("/studio/poems") });
  const create = useAction(
    (genre: PoemGenre) => api<Poem>("/studio/poems", { method: "POST", body: { genre } }),
    [["poems"]],
  );
  // The favourite flag needs the poem's current version, so read it fresh first.
  const favourite = useAction(
    async (p: Poem) => {
      const fresh = await api<Poem>(`/studio/poems/${p.id}`);
      return api(`/studio/poems/${p.id}`, {
        method: "PATCH",
        body: { version: fresh.version, isFavourite: !p.isFavourite },
      });
    },
    [["poems"]],
  );

  const shown = (poems.data ?? []).filter((p) => filter === "all" || p.genre === filter);

  return (
    <section>
      <PageTitle
        aside={
          <button
            type="button"
            disabled={create.isPending}
            className={BTN_PRIMARY}
            onClick={async () =>
              navigate(
                `/poems/${(await create.mutateAsync(filter === "all" ? "emotional" : filter)).id}`,
              )
            }
          >
            <Icon icon={Plus} />
            New poem
          </button>
        }
      >
        Poems
      </PageTitle>
      <div className="mb-6 overflow-x-auto pb-1">
        <PillTabs
          ariaLabel="Poem genre"
          tabs={TABS}
          value={filter}
          onChange={(id) => setFilter(id as Filter)}
        />
      </div>
      {create.isError && <Problem error={create.error} />}
      {poems.isPending && (
        <div aria-busy="true" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <SkeletonBlock key={i} className="aspect-[4/5] w-full" />
          ))}
        </div>
      )}
      {poems.isError && <Problem error={poems.error} />}
      {poems.data && shown.length === 0 && (
        <Empty
          title={
            filter === "all" ? "No poems yet" : `No ${GENRES[filter].label.toLowerCase()} poems yet`
          }
        >
          Press New poem and a blank postcard waits for the first line.
        </Empty>
      )}
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => {
          const g = GENRES[p.genre];
          return (
            <li key={p.id} id={p.id} className="relative">
              <Link
                to={`/poems/${p.id}`}
                aria-label={`Open ${p.title || "untitled poem"}`}
                className="block rounded-card transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <PoemCanvas
                  title={p.title}
                  text={p.contentText}
                  aesthetic={p.aesthetic}
                  excerpt
                  className="aspect-[4/5]"
                />
              </Link>
              <span
                className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption font-medium shadow-card"
                style={{ background: g.ribbon, color: g.onRibbon }}
              >
                <Icon icon={g.icon} size="sm" />
                {g.label}
              </span>
              <div className="absolute right-2 top-2 rounded-full bg-paper/80 p-1">
                <LiquidHeart
                  pressed={p.isFavourite}
                  onPressedChange={() => favourite.mutate(p)}
                  label={`Favourite ${p.title || "poem"}`}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
