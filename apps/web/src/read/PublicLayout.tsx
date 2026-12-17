import { PencilSimpleLine } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { SearchExpand, SquashToggle, type SearchGroup } from "@ptp/ui/motion";
import { useCallback, useRef, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router";
import { NibMark } from "../components/NibMark";
import { useTheme } from "../hooks/useTheme";
import { searchPublic } from "../lib/public";

/** The public frame: a quiet header, search, the theme toggle and a door back to the studio. */
export function PublicLayout() {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [empty, setEmpty] = useState("Type to search the Reading Room");
  const abort = useRef<AbortController>(undefined);

  const onQuery = useCallback((q: string) => {
    abort.current?.abort();
    if (!q.trim()) {
      setGroups([]);
      setEmpty("Type to search the Reading Room");
      return;
    }
    const c = new AbortController();
    abort.current = c;
    searchPublic(q, c.signal)
      .then((h) => {
        const label = (t: string) => t || "Untitled";
        setGroups([
          {
            label: "Novels",
            items: h.novels.map((n) => ({ id: `/read/n/${n.slug}`, label: label(n.title) })),
          },
          {
            label: "Chapters",
            items: h.chapters.map((x) => ({
              id: `/read/n/${x.bookSlug}/${x.id}`,
              label: `${label(x.title)} (${x.bookTitle})`,
            })),
          },
          {
            label: "Poems",
            items: h.poems.map((p) => ({ id: `/read/p/${p.slug}`, label: label(p.title) })),
          },
        ]);
        setEmpty("Nothing found");
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setGroups([]);
        setEmpty("Search is resting. Try again in a moment.");
      });
  }, []);

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-page focus:px-3 focus:py-2"
      >
        Skip to the page
      </a>
      <header className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-5 py-4">
        <Link to="/read" className="flex items-center gap-2 text-ink">
          <NibMark className="size-7" />
          <span className="font-heading text-heading italic">Pen to Paper</span>
        </Link>
        <nav aria-label="Reading Room" className="ml-2 flex gap-4 text-small text-sepia">
          <Link to="/read" className="hover:text-ink">
            Reading Room
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <SearchExpand
            groups={groups}
            emptyText={empty}
            onQueryChange={onQuery}
            onSelect={(path) => navigate(path)}
          />
          <SquashToggle
            label="Lamplight (dark theme)"
            checked={theme === "dark"}
            onCheckedChange={toggle}
          />
          <Link
            to="/library"
            aria-label="Open the studio"
            className="rounded-control p-2 text-sepia hover:bg-sepia-wash hover:text-ink"
          >
            <Icon icon={PencilSimpleLine} />
          </Link>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-5 pb-24 pt-4">
        <Outlet />
      </main>
    </div>
  );
}
