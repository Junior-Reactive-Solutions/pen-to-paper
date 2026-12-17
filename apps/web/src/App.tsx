import { Archive, Armchair, Books, Feather } from "@phosphor-icons/react";
import { MotionConfig, motion } from "motion/react";
import { HealthCard } from "./components/HealthCard";
import { NibMark } from "./components/NibMark";
import { PaletteCard } from "./components/PaletteCard";
import { PortsCard } from "./components/PortsCard";
import { RoadmapCard } from "./components/RoadmapCard";

const SIDEBAR = [
  { label: "Library", icon: Books },
  { label: "Poems", icon: Feather },
  { label: "Creative Box", icon: Archive },
  { label: "Reading Room", icon: Armchair },
] as const;

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="desk min-h-dvh sm:px-6 sm:py-8">
        <div className="mx-auto flex min-h-dvh max-w-[1180px] flex-col overflow-hidden bg-paper sm:min-h-0 sm:rounded-window sm:border sm:border-sepia-line sm:bg-page sm:shadow-window">
          {/* Window title bar: tablet and up. Phones get the bare page, as in the brief. */}
          <div className="hidden h-11 sm:flex items-center gap-3 border-b border-sepia-line bg-sepia-wash px-4">
            <div className="flex gap-2" aria-hidden="true">
              <span className="size-3 rounded-full bg-ink" />
              <span className="size-3 rounded-full bg-sepia" />
              <span className="size-3 rounded-full bg-blush" />
            </div>
            <p className="flex-1 truncate text-center text-sm font-medium text-sepia">
              Pen to Paper <span className="text-sepia-muted">· Studio progress</span>
            </p>
            <span className="w-[52px]" aria-hidden="true" />
          </div>

          <div className="flex flex-1 sm:min-h-[640px]">
            {/* Sidebar: where the studio will live (desktop and tablet only) */}
            <nav
              aria-label="Studio sections, coming soon"
              className="hidden w-56 shrink-0 border-r border-sepia-line bg-sepia-wash/70 p-4 md:block"
            >
              <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-sepia-muted">
                Coming soon
              </p>
              <ul className="space-y-1">
                {SIDEBAR.map(({ label, icon: Icon }) => (
                  <li
                    key={label}
                    className="flex items-center gap-2.5 rounded-control px-2.5 py-2 text-sm text-sepia-muted"
                    aria-disabled="true"
                  >
                    <Icon size={20} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            </nav>

            <main className="thin-scroll min-w-0 flex-1 p-5 sm:p-8">
              <motion.div variants={stagger} initial="hidden" animate="show">
                <motion.header
                  variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
                  className="mb-8 flex items-start gap-4"
                >
                  <NibMark
                    className="size-14 shrink-0 text-ink sm:size-16"
                    title="Pen to Paper nib"
                  />
                  <div>
                    <h1 className="font-heading text-4xl font-semibold italic tracking-tight text-ink sm:text-5xl">
                      Pen to Paper
                    </h1>
                    <p className="mt-2 max-w-xl text-base leading-relaxed text-sepia">
                      Your writing studio and little library is being built. This page shows how far
                      along it is, and checks that everything is talking to everything else.
                    </p>
                  </div>
                </motion.header>

                <div className="grid gap-5 lg:grid-cols-2">
                  <HealthCard />
                  <PortsCard />
                  <PaletteCard />
                  <RoadmapCard />
                </div>
              </motion.div>
            </main>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
