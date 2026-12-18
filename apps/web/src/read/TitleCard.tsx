import { motion, type MotionValue } from "motion/react";
import type { Turn } from "./pages";

/** Seconds for either slide: the pages off the card, or the card off the pages. */
export const CARD_SLIDE_S = 0.63;
/** How long the card rests so its name can be read. */
export const CARD_REST_MS = 850;
/** Just past the edge, so no sliver or shadow is left behind. */
export const CARD_AWAY = "-104%";

/** One change of chapter in progress. */
export interface ChapterChange {
  turn: Turn;
  /** The chapter being opened. */
  id: string;
  /** "Chapter 2", and its title when it has one. */
  name: string;
  title: string | null;
  /** in: the card is being shown. rest: it can be read while the chapter loads. out: it leaves. */
  phase: "in" | "rest" | "out";
}

/** The card shown between two chapters. It lies in the same cell as the pages, at their size. */
export function TitleCard({
  change,
  x,
  width,
  height,
  colour,
}: {
  change: ChapterChange;
  x: MotionValue<string>;
  width: number;
  height: number;
  colour: string;
}) {
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4, delay, ease: "easeOut" as const },
  });
  return (
    <div
      aria-hidden="true"
      data-testid="title-card"
      className="pointer-events-none z-[2] shadow-card [grid-area:1/1]"
      style={{ width, height }}
    >
      <div className="size-full overflow-hidden">
        <motion.div
          style={{ x }}
          className={`grid size-full place-content-center justify-items-center px-8 text-center shadow-window ${colour}`}
        >
          {change.title && (
            <motion.p {...rise(0.3)} className="mb-2 text-small text-sepia">
              {change.name}
            </motion.p>
          )}
          <motion.p
            {...rise(0.36)}
            className="text-balance font-heading text-display italic leading-tight text-ink"
          >
            {change.title || change.name}
          </motion.p>
          <motion.span {...rise(0.42)} className="mt-5 h-px w-12 bg-sepia-muted" />
        </motion.div>
      </div>
    </div>
  );
}
