import { ArrowRight, BookOpenText, PencilSimpleLine } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { Magnetic, SkeletonBlock } from "@ptp/ui/motion";
import { motion } from "motion/react";
import { Link } from "react-router";
import { Cover } from "../features/Cover";
import { GENRES } from "../features/poetry/genres";
import { PoemCanvas } from "../features/poetry/PoemCanvas";
import { Problem } from "../features/ui";
import { usePageMeta } from "../hooks/usePageMeta";
import { formatPrice, usePublicBooks, usePublicPoems, type PublicBook } from "../lib/public";
import { useAccount } from "../lib/session";
import { readProgress } from "./reader";

const rise = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } };

function Row({
  title,
  more,
  children,
}: {
  title: string;
  more?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.section variants={rise} className="mt-12" aria-label={title}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="font-heading text-title font-semibold italic text-ink">{title}</h2>
        {more && (
          <Link
            to={more}
            className="inline-flex items-center gap-1 text-small font-medium text-sepia hover:text-ink"
          >
            See all
            <Icon icon={ArrowRight} size="sm" />
          </Link>
        )}
      </div>
      {children}
    </motion.section>
  );
}

/** A shelf that scrolls sideways on a phone and lays out as a grid on wider screens. */
function CoverShelf({ books }: { books: PublicBook[] }) {
  return (
    <ul className="-mx-5 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-5">
      {books.map((b) => (
        <li key={b.id} className="w-36 shrink-0 snap-start sm:w-auto">
          <Link
            to={`/read/n/${b.slug}`}
            className="group block rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
          >
            <div className="@container transition-transform duration-200 group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
              <Cover title={b.title} subtitle={b.subtitle} style={b.coverStyle} />
            </div>
            <p className="mt-2 line-clamp-2 font-heading text-body italic leading-snug text-ink">
              {b.title}
            </p>
            <p className="text-caption text-sepia">
              {b.priceCents ? formatPrice(b.priceCents, b.currency ?? "UGX") : "Free to read"}
              {b.genre ? ` · ${b.genre}` : ""}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Featured({ book }: { book: PublicBook }) {
  return (
    <motion.section
      variants={rise}
      aria-label="Featured novel"
      className="grid items-center gap-8 rounded-card border border-sepia-line bg-page p-5 shadow-card sm:grid-cols-[11rem_1fr] sm:p-8 md:grid-cols-[13rem_1fr]"
    >
      <Link to={`/read/n/${book.slug}`} className="mx-auto block w-40 @container sm:w-full">
        <Cover title={book.title} subtitle={book.subtitle} style={book.coverStyle} />
      </Link>
      <div>
        <p className="text-small font-medium uppercase tracking-wide text-sepia-muted">
          Featured novel
        </p>
        <h1 className="mt-1 font-heading text-display font-semibold italic leading-tight tracking-tight text-ink">
          {book.title}
        </h1>
        {book.logline && (
          <p className="mt-3 max-w-xl text-reading leading-relaxed text-sepia">{book.logline}</p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Magnetic>
            <Link
              to={`/read/n/${book.slug}`}
              className="inline-flex items-center gap-2 rounded-control bg-ink px-5 py-3 text-body font-medium text-paper hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Icon icon={BookOpenText} />
              Start reading
            </Link>
          </Magnetic>
          <span className="text-small text-sepia">
            {book.wordCount.toLocaleString()} words
            {book.genre ? ` · ${book.genre}` : ""}
          </span>
        </div>
      </div>
    </motion.section>
  );
}

/** The front page for readers: a featured book, where they stopped, new arrivals and poems. */
export function Home() {
  usePageMeta({ title: "Pen to Paper | Novels and poems to read" });
  const books = usePublicBooks();
  const poems = usePublicPoems();
  const me = useAccount();

  if (books.isPending)
    return (
      <div aria-busy="true" aria-label="Opening the library" className="space-y-8">
        <SkeletonBlock className="h-72 w-full" />
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock key={i} className="aspect-[2/3] w-full" />
          ))}
        </div>
      </div>
    );
  if (books.isError) return <Problem error={books.error} />;

  const all = books.data;
  const [featured, ...rest] = all;
  const reading = all.filter((b) => readProgress(b.slug));
  const genres = [...new Set(all.map((b) => b.genre).filter((g): g is string => Boolean(g)))];

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.07 } } }}
    >
      {featured ? (
        <Featured book={featured} />
      ) : (
        <motion.section variants={rise} className="py-16 text-center">
          <h1 className="font-heading text-display font-semibold italic text-ink">
            A little library, written one page at a time.
          </h1>
          <p className="mt-3 text-body text-sepia">The first books are being shelved.</p>
        </motion.section>
      )}

      {reading.length > 0 && (
        <Row title="Continue reading">
          <CoverShelf books={reading} />
        </Row>
      )}

      {rest.length > 0 && (
        <Row title="New on the shelf" more="/read">
          <CoverShelf books={rest} />
        </Row>
      )}

      {genres.length > 1 &&
        genres.slice(0, 3).map((g) => {
          const shelf = all.filter((b) => b.genre === g);
          return shelf.length > 1 ? (
            <Row key={g} title={g} more="/read">
              <CoverShelf books={shelf} />
            </Row>
          ) : null;
        })}

      {poems.data && poems.data.length > 0 && (
        <Row title="Poems for every mood" more="/read?show=poems">
          <ul className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {poems.data.slice(0, 8).map((p) => {
              const g = GENRES[p.genre];
              return (
                <li key={p.id} className="relative w-56 shrink-0 snap-start sm:w-auto">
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
                  <span
                    className="mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-caption font-medium"
                    style={{ background: g.ribbon, color: g.onRibbon }}
                  >
                    <Icon icon={g.icon} size="sm" />
                    {g.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </Row>
      )}

      <motion.section
        variants={rise}
        className="mt-16 grid gap-6 rounded-card bg-sepia-wash p-6 sm:grid-cols-2 sm:p-8"
      >
        {!me.data ? (
          <div>
            <h2 className="font-heading text-heading font-semibold italic text-ink">
              Keep your place in every book
            </h2>
            <p className="mt-1 text-small text-sepia">
              A free reader account remembers what you are reading and unlocks full novels when you
              buy them.
            </p>
            <Link
              to="/register"
              className="mt-4 inline-flex rounded-control bg-ink px-4 py-2.5 text-small font-medium text-paper hover:bg-ink-soft"
            >
              Create a reader account
            </Link>
          </div>
        ) : (
          <div>
            <h2 className="font-heading text-heading font-semibold italic text-ink">
              Welcome back, {me.data.name.split(" ")[0]}
            </h2>
            <p className="mt-1 text-small text-sepia">
              Everything you have unlocked is ready whenever you are.
            </p>
          </div>
        )}
        <div className="sm:border-l sm:border-sepia-line sm:pl-6">
          <h2 className="font-heading text-heading font-semibold italic text-ink">
            For the writer
          </h2>
          <p className="mt-1 text-small text-sepia">
            The studio where these books are written is private to the author.
          </p>
          <Link
            to={me.data?.role === "author" ? "/studio" : "/sign-in?next=/studio"}
            className="mt-4 inline-flex items-center gap-2 rounded-control border border-sepia-line bg-page px-4 py-2.5 text-small font-medium text-ink hover:bg-paper"
          >
            <Icon icon={PencilSimpleLine} />
            Open the studio
          </Link>
        </div>
      </motion.section>
    </motion.div>
  );
}
