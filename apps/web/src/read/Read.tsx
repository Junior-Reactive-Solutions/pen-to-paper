import { PillTabs, SkeletonBlock } from "@ptp/ui/motion";
import { POEM_GENRES, type PoemGenre } from "@ptp/shared";
import { Icon } from "@ptp/ui/Icon";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Cover } from "../features/Cover";
import { GENRES } from "../features/poetry/genres";
import { PoemCanvas } from "../features/poetry/PoemCanvas";
import { Empty, PageTitle, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { formatPrice, usePublicBooks, usePublicPoems } from "../lib/public";
import { LikeButton } from "./LikeButton";

const KINDS = [
  { id: "novels", label: "Novels" },
  { id: "poems", label: "Poems" },
] as const;

const ALL = [
  { id: "all", label: "All moods" },
  ...POEM_GENRES.map((g) => ({ id: g, label: GENRES[g].label, icon: GENRES[g].icon })),
];

function Shelf() {
  const books = usePublicBooks();
  if (books.isPending)
    return (
      <div
        className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4"
        aria-busy="true"
        aria-label="Loading novels"
      >
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBlock key={i} className="aspect-[2/3] w-full" />
        ))}
      </div>
    );
  if (books.isError) return <Problem error={books.error} />;
  if (!books.data.length)
    return (
      <Empty title="The shelf is being filled">No novels are published yet. Check back soon.</Empty>
    );
  return (
    <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
      {books.data.map((b) => (
        <li key={b.id}>
          <Link
            to={`/read/n/${b.slug}`}
            className="block rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            <div className="@container">
              <Cover title={b.title} subtitle={b.subtitle} style={b.coverStyle} />
            </div>
            <p className="mt-2 font-heading text-body italic text-ink">{b.title}</p>
            <p className="text-small text-sepia">
              {b.genre ? `${b.genre} · ` : ""}
              {b.priceCents
                ? formatPrice(b.priceCents, b.currency ?? "UGX")
                : `${b.wordCount.toLocaleString()} words`}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Verses() {
  const poems = usePublicPoems();
  const [genre, setGenre] = useState<"all" | PoemGenre>("all");
  if (poems.isPending)
    return (
      <div
        className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4"
        aria-busy="true"
        aria-label="Loading poems"
      >
        {[0, 1, 2, 3].map((i) => (
          <SkeletonBlock key={i} className="aspect-[2/3] w-full" />
        ))}
      </div>
    );
  if (poems.isError) return <Problem error={poems.error} />;
  const shown = poems.data.filter((p) => genre === "all" || p.genre === genre);
  return (
    <div>
      <div className="no-scrollbar -mx-1 mb-6 overflow-x-auto px-1 pb-1">
        <PillTabs
          ariaLabel="Poem mood"
          tabs={ALL}
          value={genre}
          onChange={(v) => setGenre(v as "all" | PoemGenre)}
        />
      </div>
      {shown.length === 0 ? (
        <Empty title="Nothing here yet">
          {genre === "all" ? "No poems are published yet." : "No poems in this mood yet."}
        </Empty>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => {
            const g = GENRES[p.genre];
            return (
              <li key={p.id} className="relative">
                <Link
                  to={`/read/p/${p.slug}`}
                  aria-label={`Read ${p.title || "untitled poem"}`}
                  className="block rounded-card transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <PoemCanvas
                    title={p.title}
                    text={p.contentText ?? ""}
                    aesthetic={p.aesthetic}
                    excerpt
                    className="aspect-[4/5]"
                  />
                </Link>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption font-medium"
                    style={{ background: g.ribbon, color: g.onRibbon }}
                  >
                    <Icon icon={g.icon} size="sm" />
                    {g.label}
                  </span>
                  <LikeButton type="poem" id={p.id} title={p.title} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function Read() {
  usePageMeta({ title: "Browse | Pen to Paper" });
  const [params, setParams] = useSearchParams();
  const kind: (typeof KINDS)[number]["id"] = params.get("show") === "poems" ? "poems" : "novels";
  const setKind = (k: string) =>
    setParams(k === "poems" ? { show: "poems" } : {}, { replace: true });
  return (
    <section>
      <PageTitle>Reading Room</PageTitle>
      <p className="-mt-3 mb-6 max-w-xl text-body text-sepia">
        Novels and poems, read here as they are finished.
      </p>
      <div className="mb-6">
        <PillTabs ariaLabel="What to read" tabs={KINDS} value={kind} onChange={(v) => setKind(v)} />
      </div>
      {kind === "novels" ? <Shelf /> : <Verses />}
    </section>
  );
}
