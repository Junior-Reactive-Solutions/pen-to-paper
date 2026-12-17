import { Link, useParams } from "react-router";
import { GENRES } from "../features/poetry/genres";
import { PoemCanvas } from "../features/poetry/PoemCanvas";
import { BTN, Empty, Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { ApiError } from "../lib/http";
import { usePublicPoem } from "../lib/public";
import { LikeButton } from "./LikeButton";

export function ReadPoem() {
  const { slug = "" } = useParams();
  const poem = usePublicPoem(slug);
  usePageMeta({ title: `${poem.data?.title || "Poem"} | Pen to Paper` });

  if (poem.isPending)
    return (
      <p aria-busy="true" className="text-body text-sepia">
        Unfolding the page…
      </p>
    );
  if (poem.isError || !poem.data) {
    const missing = poem.error instanceof ApiError && poem.error.status === 404;
    return missing ? (
      <Empty title="This poem is not on the wall">
        It may not be published yet.{" "}
        <Link to="/read" className="underline">
          Back to the Reading Room
        </Link>
      </Empty>
    ) : (
      <Problem error={poem.error} />
    );
  }
  const p = poem.data;
  const g = GENRES[p.genre];

  return (
    <article className="mx-auto max-w-2xl">
      <p className="mb-3 text-small text-sepia">
        <Link to="/read" className="hover:text-ink">
          Reading Room
        </Link>{" "}
        · {g.label}
      </p>
      <PoemCanvas
        title={p.title}
        text={p.contentText ?? ""}
        aesthetic={p.aesthetic}
        className="min-h-[28rem]"
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <LikeButton type="poem" id={p.id} title={p.title} />
        <button
          type="button"
          className={BTN}
          onClick={() => {
            const url = window.location.href;
            if (navigator.share)
              void navigator.share({ title: p.title, url }).catch(() => undefined);
            else void navigator.clipboard?.writeText(url);
          }}
        >
          Share
        </button>
      </div>
    </article>
  );
}
