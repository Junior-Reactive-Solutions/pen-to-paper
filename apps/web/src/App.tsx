import {
  Archive,
  Armchair,
  Books,
  Feather,
  Keyboard,
  Moon,
  SidebarSimple,
  Sun,
} from "@phosphor-icons/react";
import { MotionConfig, motion } from "motion/react";
import { useMemo, useState } from "react";
import { useShortcuts } from "./hooks/useShortcuts";
import { useTheme } from "./hooks/useTheme";
import { formatCombo, isMacPlatform, type Shortcut } from "./lib/shortcuts";
import { ShortcutSheet } from "./components/ShortcutSheet";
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
  const { theme, toggle: toggleTheme } = useTheme();
  const [helpOpen, setHelpOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const mac = isMacPlatform();

  const shortcuts = useMemo<Shortcut[]>(
    () => [
      {
        id: "help",
        keys: "?",
        label: "Show keyboard shortcuts",
        group: "General",
        run: () => setHelpOpen(true),
      },
      {
        id: "help-mod",
        keys: "mod+/",
        label: "Show keyboard shortcuts",
        group: "General",
        allowInEditable: true,
        run: () => setHelpOpen(true),
      },
      {
        id: "theme",
        keys: "mod+.",
        label: "Switch between Paper and Lamplight",
        group: "General",
        allowInEditable: true,
        run: toggleTheme,
      },
      {
        id: "sidebar",
        keys: "mod+\\",
        label: "Show or hide the sidebar",
        group: "Navigate",
        allowInEditable: true,
        run: () => setSidebarOpen((v) => !v),
      },
      { id: "search", keys: "mod+k", label: "Search your library", group: "Navigate" },
      { id: "new", keys: "alt+n", label: "New idea, poem or chapter", group: "Writing" },
      { id: "save", keys: "mod+s", label: "Save now", group: "Writing" },
      { id: "next", keys: "mod+enter", label: "Start the next chapter", group: "Writing" },
    ],
    [toggleTheme],
  );
  useShortcuts(shortcuts);

  return (
    <MotionConfig reducedMotion="user">
      <div className="desk min-h-dvh sm:px-6 sm:py-8">
        <div className="mx-auto flex min-h-dvh max-w-[1180px] flex-col overflow-hidden bg-paper sm:min-h-0 sm:rounded-window sm:border sm:border-sepia-line sm:bg-page sm:shadow-window">
          <div className="flex flex-1 sm:min-h-[640px]">
            {/* Sidebar: where the studio will live (desktop and tablet only) */}
            <nav
              aria-label="Studio sections, coming soon"
              className={`w-56 shrink-0 border-r border-sepia-line bg-sepia-wash/70 p-4 ${sidebarOpen ? "hidden md:block" : "hidden"}`}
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
                  <div className="min-w-0 flex-1">
                    <h1 className="font-heading text-4xl font-semibold italic tracking-tight text-ink sm:text-5xl">
                      Pen to Paper
                    </h1>
                    <p className="mt-2 max-w-xl text-base leading-relaxed text-sepia">
                      Your writing studio and little library is being built. This page shows how far
                      along it is, and checks that everything is talking to everything else.
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSidebarOpen((v) => !v)}
                      aria-label="Show or hide the sidebar"
                      aria-pressed={sidebarOpen}
                      className="hidden size-10 place-items-center rounded-control text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-ink md:grid"
                    >
                      <SidebarSimple size={22} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      aria-label={
                        theme === "dark" ? "Switch to Paper (light)" : "Switch to Lamplight (dark)"
                      }
                      className="grid size-10 place-items-center rounded-control text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-ink"
                    >
                      {theme === "dark" ? (
                        <Sun size={22} aria-hidden="true" />
                      ) : (
                        <Moon size={22} aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setHelpOpen(true)}
                      aria-label="Keyboard shortcuts"
                      title={`Keyboard shortcuts (${formatCombo("?", mac).join("")})`}
                      className="grid size-10 place-items-center rounded-control text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-ink"
                    >
                      <Keyboard size={22} aria-hidden="true" />
                    </button>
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
      <ShortcutSheet open={helpOpen} onClose={() => setHelpOpen(false)} shortcuts={shortcuts} />
    </MotionConfig>
  );
}
