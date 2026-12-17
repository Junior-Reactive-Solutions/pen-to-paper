import { Armchair, Books, Feather, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { Magnetic, SquashToggle } from "@ptp/ui/motion";
import { MotionConfig, motion } from "motion/react";
import { Link } from "react-router";
import { NibMark } from "../components/NibMark";
import { usePageMeta } from "../hooks/usePageMeta";
import { useTheme } from "../hooks/useTheme";

const PARTS: ReadonlyArray<{ icon: PhosphorIcon; title: string; text: string }> = [
  {
    icon: Books,
    title: "Novels on a shelf",
    text: "Covers facing out, chapters in order, and a next chapter always waiting.",
  },
  {
    icon: Feather,
    title: "Poems by mood",
    text: "Romance, terror, wit, gothic, sorrow and more, each with its own backdrop.",
  },
  {
    icon: Armchair,
    title: "A quiet Reading Room",
    text: "Finished chapters, free to read and easy on the eyes.",
  },
];

const SPINES = [
  { w: 44, h: 150, c: "bg-ink" },
  { w: 34, h: 118, c: "bg-sepia" },
  { w: 48, h: 168, c: "bg-vandyke" },
  { w: 38, h: 132, c: "bg-sepia-wash border border-sepia-line" },
  { w: 42, h: 158, c: "bg-sepia" },
  { w: 34, h: 124, c: "bg-ink" },
];

function Shelf() {
  return (
    <div aria-hidden="true" className="mt-10 sm:mt-0">
      <div className="flex items-end justify-center gap-1.5 sm:justify-end">
        {SPINES.map((s, i) => (
          <div
            key={i}
            style={{ width: s.w, height: s.h }}
            className={`relative rounded-t-md ${s.c}`}
          >
            <i className="absolute inset-x-0 top-[22%] h-0.5 bg-paper/50" />
            <i className="absolute inset-x-0 bottom-[18%] h-0.5 bg-paper/50" />
          </div>
        ))}
      </div>
      <div className="h-3 rounded-sm bg-sepia-line" />
      <div className="mx-2 h-2 bg-sepia-wash" />
    </div>
  );
}

export function Landing() {
  usePageMeta({ title: "Pen to Paper" });
  const { theme, toggle } = useTheme();

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-paper">
        <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 md:px-10">
          <Link to="/" className="flex items-center gap-2.5 text-ink">
            <NibMark className="size-8" />
            <span className="font-heading text-heading font-semibold italic">Pen to Paper</span>
          </Link>
          <SquashToggle
            label="Lamplight (dark theme)"
            checked={theme === "dark"}
            onCheckedChange={toggle}
          />
        </header>

        <main className="mx-auto max-w-5xl px-5 pb-20 md:px-10">
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
            className="grid items-end gap-10 pt-10 sm:grid-cols-[1.4fr_1fr] md:pt-20"
          >
            <div>
              <h1 className="font-heading text-balance text-display font-semibold italic leading-[1.05] tracking-tight text-ink">
                A little library, written one page at a time.
              </h1>
              <p className="mt-5 max-w-xl text-reading leading-relaxed text-sepia">
                Pen to Paper is a private studio for novels and poems, with a quiet Reading Room for
                anyone who would like to read along.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Magnetic>
                  <Link
                    to="/reading-room"
                    className="inline-flex rounded-control bg-ink px-6 py-3 text-body font-medium text-paper hover:bg-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    Enter the Reading Room
                  </Link>
                </Magnetic>
                <Link
                  to="/studio"
                  className="rounded-control px-1 py-2 text-body font-medium text-sepia underline decoration-sepia-line decoration-2 underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  Open the studio
                </Link>
              </div>
            </div>
            <Shelf />
          </motion.section>

          <section aria-label="What you will find" className="mt-20 grid gap-5 md:grid-cols-3">
            {PARTS.map(({ icon, title, text }) => (
              <div
                key={title}
                className="rounded-card border border-sepia-line bg-page p-5 shadow-card"
              >
                <span className="grid size-10 place-items-center rounded-control bg-sepia-wash text-sepia">
                  <Icon icon={icon} size="lg" weight="duotone" />
                </span>
                <h2 className="mt-4 font-heading text-heading font-semibold text-ink">{title}</h2>
                <p className="mt-1.5 text-small leading-relaxed text-sepia">{text}</p>
              </div>
            ))}
          </section>
        </main>

        <footer className="border-t border-sepia-line px-5 py-6 text-center text-small text-sepia-muted">
          Pen to Paper. Written slowly, on purpose.
        </footer>
      </div>
    </MotionConfig>
  );
}
