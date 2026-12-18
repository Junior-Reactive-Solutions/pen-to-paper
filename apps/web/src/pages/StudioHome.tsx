import {
  Archive,
  ArrowRight,
  Armchair,
  Books,
  ChartLineUp,
  Feather,
  PencilSimpleLine,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { MaskReveal } from "@ptp/ui/motion";
import { motion } from "motion/react";
import { Link } from "react-router";
import { Cover } from "../features/Cover";
import { usePageMeta } from "../hooks/usePageMeta";
import { useAccount } from "../lib/session";
import { useBooks, useIdeas } from "../lib/studio";

const DOORS: ReadonlyArray<{ to: string; icon: PhosphorIcon; title: string; text: string }> = [
  { to: "/library", icon: Books, title: "Library", text: "Your novels, on the shelf." },
  { to: "/poems", icon: Feather, title: "Poems", text: "Every mood, every backdrop." },
  { to: "/ideas", icon: Archive, title: "Creative Box", text: "Sparks, plots and summaries." },
  { to: "/", icon: Armchair, title: "Reading Room", text: "See it the way readers do." },
];

function greeting(hour = new Date().getHours()) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const rise = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } };

/** The writer's front door: where she left off, and a way into every room of the studio. */
export function StudioHome() {
  usePageMeta({ title: "Studio | Pen to Paper", noindex: true });
  const me = useAccount();
  const books = useBooks();
  const ideas = useIdeas();
  const latest = books.data
    ? [...books.data].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
    : undefined;
  const first = me.data?.name?.split(" ")[0];

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.06 } } }}
    >
      <motion.header variants={rise} className="mb-8">
        <p className="text-small font-medium uppercase tracking-wide text-sepia-muted">
          The writer’s desk
        </p>
        <MaskReveal from="bottom">
          <h1 className="mt-1 font-heading text-display font-semibold italic tracking-tight text-ink">
            {greeting()}
            {first ? `, ${first}` : ""}.
          </h1>
        </MaskReveal>
      </motion.header>

      <motion.section variants={rise} aria-labelledby="continue" className="mb-10">
        <h2 id="continue" className="sr-only">
          Continue writing
        </h2>
        {latest ? (
          <Link
            to={`/library/${latest.id}`}
            className="group flex items-center gap-5 rounded-card border border-sepia-line bg-page p-4 shadow-card hover:border-sepia focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:p-5"
          >
            <div className="w-20 shrink-0 @container sm:w-24">
              <Cover title={latest.title} subtitle={latest.subtitle} style={latest.coverStyle} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-small text-sepia">Pick up where you left off</p>
              <p className="mt-0.5 line-clamp-2 font-heading text-title leading-tight font-semibold italic text-ink">
                {latest.title}
              </p>
              <p className="mt-1 text-small text-sepia-muted">
                {latest.wordCount.toLocaleString()} words
                {latest.chapterCount !== undefined ? ` · ${latest.chapterCount} chapters` : ""}
              </p>
            </div>
            <Icon
              icon={ArrowRight}
              size="lg"
              className="shrink-0 text-sepia transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            />
          </Link>
        ) : (
          <Link
            to="/library"
            className="flex items-center gap-4 rounded-card border border-dashed border-sepia-line bg-page p-5 text-sepia hover:text-ink"
          >
            <Icon icon={PencilSimpleLine} size="lg" />
            {books.isPending ? "Finding your books…" : "Start your first novel"}
          </Link>
        )}
      </motion.section>

      <motion.ul variants={rise} className="grid gap-4 sm:grid-cols-2">
        {DOORS.map(({ to, icon, title, text }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex h-full items-start gap-4 rounded-card border border-sepia-line bg-page p-5 shadow-card hover:border-sepia focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-control bg-sepia-wash text-sepia">
                <Icon icon={icon} size="lg" weight="duotone" />
              </span>
              <span>
                <span className="block font-heading text-heading font-semibold text-ink">
                  {title}
                  {to === "/library" && books.data ? ` (${books.data.length})` : ""}
                  {to === "/ideas" && ideas.data ? ` (${ideas.data.length})` : ""}
                </span>
                <span className="mt-0.5 block text-small text-sepia">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </motion.ul>

      <motion.p variants={rise} className="mt-10 text-small text-sepia-muted">
        <Link
          to="/studio/progress"
          className="inline-flex items-center gap-1.5 underline decoration-sepia-line underline-offset-4 hover:text-ink"
        >
          <Icon icon={ChartLineUp} size="sm" />
          See how far the build has come
        </Link>
      </motion.p>
    </motion.div>
  );
}
