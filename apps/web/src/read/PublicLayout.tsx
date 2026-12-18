import { UserCircle } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { OriginMenu, SearchExpand, SquashToggle, type SearchGroup } from "@ptp/ui/motion";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { NibMark } from "../components/NibMark";
import { useTheme } from "../hooks/useTheme";
import { searchPublic } from "../lib/public";
import { signOut, useAccount } from "../lib/session";

const NAV = ({ isActive }: { isActive: boolean }) =>
  `rounded-control px-2 py-1.5 ${isActive ? "text-ink font-medium" : "text-sepia hover:text-ink"}`;

/** Sign in and register for visitors; a small menu once signed in. */
function AccountArea() {
  const me = useAccount();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const here = encodeURIComponent(location.pathname);
  if (me.isPending) return <span className="w-16" aria-hidden="true" />;
  if (!me.data)
    return (
      <div className="flex items-center gap-1">
        <Link
          to={`/sign-in?next=${here}`}
          className="rounded-control px-2 py-2 text-small font-medium text-sepia hover:text-ink"
        >
          Sign in
        </Link>
        <Link
          to={`/register?next=${here}`}
          className="hidden rounded-control bg-ink px-3 py-2 text-small font-medium text-paper hover:bg-ink-soft sm:inline-flex"
        >
          Register
        </Link>
      </div>
    );
  const items = [
    { id: "account", label: "Your account", onSelect: () => navigate("/account") },
    ...(me.data.role === "author"
      ? [{ id: "studio", label: "Open the studio", onSelect: () => navigate("/studio") }]
      : []),
    {
      id: "out",
      label: "Sign out",
      onSelect: () =>
        void signOut().then(() => {
          queryClient.setQueryData(["me"], null);
          void queryClient.invalidateQueries({ queryKey: ["public"] });
        }),
    },
  ];
  return (
    <OriginMenu
      triggerLabel={`Account: ${me.data.name}`}
      trigger={
        <span className="flex items-center gap-1.5">
          <Icon icon={UserCircle} />
          <span className="hidden max-w-[8rem] truncate sm:inline">
            {me.data.name.split(" ")[0]}
          </span>
        </span>
      }
      items={items}
    />
  );
}

/** The public frame: a quiet header, search, the theme toggle and a door back to the studio. */
export function PublicLayout() {
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [empty, setEmpty] = useState("Type to search the Reading Room");
  const abort = useRef<AbortController>(undefined);
  // On a phone the open search field gets the whole row; the rest steps aside until it closes.
  const [searching, setSearching] = useState(false);
  const aside = searching ? "max-sm:hidden" : "";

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
      <header className="sticky top-0 z-30 border-b border-sepia-line/60 bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3 sm:gap-3 sm:px-5">
          <Link to="/" className={`flex shrink-0 items-center gap-2 text-ink ${aside}`}>
            <NibMark className="size-7" />
            <span className="hidden font-heading text-heading italic min-[420px]:inline">
              Pen to Paper
            </span>
          </Link>
          <nav aria-label="Reading Room" className="ml-1 hidden gap-1 text-small md:flex">
            <NavLink to="/" end className={NAV}>
              Home
            </NavLink>
            <NavLink to="/read" className={NAV}>
              Browse
            </NavLink>
          </nav>
          <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
            <SearchExpand
              groups={groups}
              emptyText={empty}
              onQueryChange={onQuery}
              onSelect={(path) => navigate(path)}
              placeholder="Search books and poems"
              labelled
              open={searching}
              onOpenChange={setSearching}
            />
            <div className={`flex items-center gap-1 sm:gap-2 ${aside}`}>
              <SquashToggle
                label="Lamplight (dark theme)"
                checked={theme === "dark"}
                onCheckedChange={toggle}
              />
              <AccountArea />
            </div>
          </div>
        </div>
        <nav
          aria-label="Reading Room sections"
          className="mx-auto flex max-w-5xl gap-1 px-3 pb-2 text-small md:hidden"
        >
          <NavLink to="/" end className={NAV}>
            Home
          </NavLink>
          <NavLink to="/read" className={NAV}>
            Browse
          </NavLink>
        </nav>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-5 pb-24 pt-6">
        <Outlet />
      </main>
      <footer className="border-t border-sepia-line px-5 py-6 text-center text-small text-sepia-muted">
        Pen to Paper. Written slowly, on purpose.{" "}
        <Link
          to="/studio"
          className="underline decoration-sepia-line underline-offset-4 hover:text-ink"
        >
          For the writer
        </Link>
      </footer>
    </div>
  );
}
