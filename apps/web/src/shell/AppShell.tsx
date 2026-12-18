import { ChartLineUp, Keyboard, MagnifyingGlass, SignOut } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { SearchExpand, SquashToggle } from "@ptp/ui/motion";
import { MotionConfig } from "motion/react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Outlet, useNavigate } from "react-router";
import { NibMark } from "../components/NibMark";
import { signOut } from "../lib/session";
import { ShortcutSheet } from "../components/ShortcutSheet";
import { useMediaQuery, WIDE } from "../hooks/useMediaQuery";
import { usePageMeta } from "../hooks/usePageMeta";
import { useShortcuts } from "../hooks/useShortcuts";
import { useStudioSearch } from "../hooks/useStudioSearch";
import { useSidebar } from "../hooks/useSidebar";
import { useTheme } from "../hooks/useTheme";
import type { Shortcut } from "../lib/shortcuts";
import { Dock } from "./Dock";
import { Sheet } from "./Sheet";
import { Sidebar } from "./Sidebar";
import { TabBar } from "./TabBar";

const ROW =
  "flex w-full items-center gap-3 rounded-control px-3 py-3 text-left text-body text-sepia hover:bg-sepia-wash";

export function AppShell() {
  const navigate = useNavigate();
  usePageMeta({ title: "Studio | Pen to Paper", noindex: true });
  const { theme, toggle: toggleTheme } = useTheme();
  const sidebar = useSidebar();
  const wide = useMediaQuery(WIDE);
  const [helpOpen, setHelpOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const search = useStudioSearch();
  const queryClient = useQueryClient();
  async function leave() {
    setMoreOpen(false);
    await signOut();
    queryClient.setQueryData(["me"], null);
    navigate("/");
  }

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
        run: sidebar.toggle,
      },
      {
        id: "search",
        keys: "mod+k",
        label: "Search your library",
        group: "Navigate",
        allowInEditable: true,
        run: () => setSearchOpen(true),
      },
      { id: "new", keys: "alt+n", label: "New idea, poem or chapter", group: "Writing" },
      { id: "save", keys: "mod+s", label: "Save now", group: "Writing" },
      { id: "next", keys: "mod+enter", label: "Start the next chapter", group: "Writing" },
    ],
    [toggleTheme, sidebar.toggle],
  );
  useShortcuts(shortcuts);

  return (
    <MotionConfig reducedMotion="user">
      {!wide && (
        // On a phone the search sits in plain sight at the top, never tucked under "More".
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-sepia-line bg-page/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur">
          <Link to="/studio" className="flex flex-1 items-center gap-2 py-2.5 text-ink">
            <NibMark className="size-6" />
            <span className="font-heading text-body font-semibold italic">Studio</span>
          </Link>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-10 items-center gap-2 rounded-full bg-sepia-wash px-4 text-small text-sepia hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            <Icon icon={MagnifyingGlass} />
            Search
          </button>
        </header>
      )}
      <div className="desk flex min-h-dvh">
        {wide && sidebar.open && <Sidebar />}
        <main className="min-w-0 flex-1 px-5 pt-6 pb-32 md:px-10 md:pt-12">
          <div className="mx-auto max-w-5xl">
            <Outlet />
          </div>
        </main>
      </div>

      {wide ? (
        <Dock
          theme={theme}
          sidebarOpen={sidebar.open}
          searchOpen={searchOpen}
          searchGroups={search.groups}
          onSearchSelect={(path) => navigate(path)}
          searchEmptyText={search.emptyText}
          searchBusy={search.busy}
          onSearchQuery={search.onQueryChange}
          onSearchOpenChange={setSearchOpen}
          onToggleSidebar={sidebar.toggle}
          onToggleTheme={toggleTheme}
          onShowShortcuts={() => setHelpOpen(true)}
        />
      ) : (
        <TabBar onMore={() => setMoreOpen(true)} />
      )}

      <ShortcutSheet open={helpOpen} onClose={() => setHelpOpen(false)} shortcuts={shortcuts} />

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="More">
        <div className="grid gap-1">
          <div className={ROW}>
            <span className="flex-1">Lamplight (dark theme)</span>
            <SquashToggle
              label="Lamplight (dark theme)"
              checked={theme === "dark"}
              onCheckedChange={toggleTheme}
            />
          </div>
          <Link to="/studio/progress" onClick={() => setMoreOpen(false)} className={ROW}>
            <Icon icon={ChartLineUp} />
            Build progress
          </Link>
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setHelpOpen(true);
            }}
            className={ROW}
          >
            <Icon icon={Keyboard} />
            Keyboard shortcuts
          </button>
          <button type="button" onClick={leave} className={ROW}>
            <Icon icon={SignOut} />
            Sign out
          </button>
        </div>
      </Sheet>

      {!wide && (
        <Sheet open={searchOpen} onClose={() => setSearchOpen(false)} title="Search">
          <SearchExpand
            groups={search.groups}
            emptyText={search.emptyText}
            busy={search.busy}
            onQueryChange={search.onQueryChange}
            onSelect={(path) => {
              navigate(path);
              setSearchOpen(false);
            }}
            placeholder="Search novels, poems and ideas"
            alwaysOpen
          />
        </Sheet>
      )}
    </MotionConfig>
  );
}
