import { Keyboard, Plus, SidebarSimple } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { CrossfadeIcon, SearchExpand, SquashToggle } from "@ptp/ui/motion";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { SearchGroup } from "@ptp/ui/motion";
import type { Theme } from "../hooks/useTheme";

interface DockButtonProps {
  label: string;
  onClick?: () => void;
  soon?: boolean;
  pressed?: boolean;
  children: ReactNode;
}

function DockButton({ label, onClick, soon, pressed, children }: DockButtonProps) {
  return (
    <motion.button
      type="button"
      aria-label={soon ? `${label} (coming soon)` : label}
      aria-pressed={pressed}
      aria-disabled={soon || undefined}
      title={soon ? `${label}, coming soon` : label}
      onClick={soon ? undefined : onClick}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 500, damping: 32 }}
      className={`grid size-11 place-items-center rounded-control text-sepia hover:bg-sepia-wash ${
        soon ? "cursor-default opacity-55" : ""
      }`}
    >
      {children}
    </motion.button>
  );
}

interface DockProps {
  theme: Theme;
  sidebarOpen: boolean;
  searchOpen: boolean;
  searchGroups?: readonly SearchGroup[];
  /** Called with the path of the chosen result. */
  onSearchSelect?: (path: string) => void;
  searchEmptyText?: string;
  searchBusy?: boolean;
  onSearchQuery?: (q: string) => void;
  onSearchOpenChange: (open: boolean) => void;
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
  onShowShortcuts: () => void;
}

export function Dock({
  theme,
  sidebarOpen,
  searchOpen,
  searchGroups = [],
  onSearchSelect,
  searchEmptyText,
  searchBusy,
  onSearchQuery,
  onSearchOpenChange,
  onToggleSidebar,
  onToggleTheme,
  onShowShortcuts,
}: DockProps) {
  return (
    <nav
      aria-label="Quick actions"
      className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit items-center gap-1 rounded-window border border-sepia-line bg-page p-1.5 shadow-window"
    >
      <DockButton label="Show or hide the sidebar" pressed={sidebarOpen} onClick={onToggleSidebar}>
        <CrossfadeIcon iconKey={sidebarOpen ? "open" : "closed"}>
          <Icon icon={SidebarSimple} size="lg" weight={sidebarOpen ? "fill" : "regular"} />
        </CrossfadeIcon>
      </DockButton>
      <span aria-hidden="true" className="mx-1 h-6 w-px bg-sepia-line" />
      <DockButton label="New" soon>
        <Icon icon={Plus} size="lg" />
      </DockButton>
      <SearchExpand
        groups={searchGroups}
        emptyText={searchEmptyText}
        busy={searchBusy}
        onQueryChange={onSearchQuery}
        onSelect={(path) => {
          onSearchSelect?.(path);
          onSearchOpenChange(false);
        }}
        placement="above"
        open={searchOpen}
        onOpenChange={onSearchOpenChange}
      />
      <span className="mx-1 grid h-11 place-items-center">
        <SquashToggle
          label="Lamplight (dark theme)"
          checked={theme === "dark"}
          onCheckedChange={onToggleTheme}
        />
      </span>
      <DockButton label="Keyboard shortcuts" onClick={onShowShortcuts}>
        <Icon icon={Keyboard} size="lg" />
      </DockButton>
    </nav>
  );
}
