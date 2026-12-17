import { MagnifyingGlass } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "../Icon";
import { cute } from "./springs";
import { useReducedMotion } from "./prefs";

export interface SearchResult {
  id: string;
  label: string;
}
export interface SearchGroup {
  label: string;
  items: readonly SearchResult[];
}

interface SearchExpandProps {
  groups: readonly SearchGroup[];
  onQueryChange?: (query: string) => void;
  onSelect?: (id: string) => void;
  emptyText?: string;
  /** Which way the results panel opens. Use "above" for a control at the bottom of the screen. */
  placement?: "below" | "above";
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Keep the field open, for use inside a sheet. */
  alwaysOpen?: boolean;
}

/** A magnifier that widens into a search field with grouped, keyboard-navigable results. */
export function SearchExpand({
  groups,
  onQueryChange,
  onSelect,
  emptyText = "Nothing to search yet",
  placement = "below",
  open: openProp,
  onOpenChange,
  alwaysOpen = false,
}: SearchExpandProps) {
  const reduced = useReducedMotion();
  const listId = useId();
  const [innerOpen, setInnerOpen] = useState(false);
  const open = alwaysOpen || (openProp ?? innerOpen);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const trigger = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  function setOpen(next: boolean) {
    setInnerOpen(next);
    onOpenChange?.(next);
  }

  useEffect(() => {
    if (wasOpen.current && !open) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);

  function choose(id: string) {
    onSelect?.(id);
    if (!alwaysOpen) setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (flat.length ? (i + 1) % flat.length : -1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (flat.length ? (i <= 0 ? flat.length - 1 : i - 1) : -1));
    } else if (e.key === "Enter") {
      const item = flat[active];
      if (item) {
        e.preventDefault();
        choose(item.id);
      }
    } else if (e.key === "Escape" && !alwaysOpen) {
      e.stopPropagation();
      setOpen(false);
    }
  }

  if (!open) {
    return (
      <button
        ref={trigger}
        type="button"
        aria-label="Search"
        aria-expanded="false"
        onClick={() => setOpen(true)}
        className="grid size-11 place-items-center rounded-control text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-ink"
      >
        <Icon icon={MagnifyingGlass} size="lg" />
      </button>
    );
  }

  let index = -1;
  return (
    <motion.div
      className="relative"
      initial={reduced ? false : { width: 44 }}
      animate={{ width: "min(20rem, calc(100vw - 3rem))" }}
      transition={reduced ? { duration: 0.01 } : cute}
    >
      <div className="flex h-11 items-center gap-2 rounded-control bg-sepia-wash px-3">
        <Icon icon={MagnifyingGlass} size="md" />
        <input
          autoFocus
          role="combobox"
          aria-label="Search"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          value={query}
          placeholder="Search your library"
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(-1);
            onQueryChange?.(e.target.value);
          }}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-small text-ink outline-none placeholder:text-sepia-muted"
        />
      </div>
      <div
        className={`absolute inset-x-0 z-50 rounded-card border border-sepia-line bg-page p-2 shadow-window ${
          placement === "above" ? "bottom-full mb-2" : "top-full mt-2"
        }`}
      >
        {flat.length === 0 ? (
          <p className="px-3 py-2 text-small text-sepia-muted">{emptyText}</p>
        ) : (
          <ul id={listId} role="listbox" aria-label="Results">
            {groups.map((g) => (
              <li key={g.label} role="presentation">
                <p className="px-3 pt-2 pb-1 text-caption font-semibold uppercase tracking-wide text-sepia-muted">
                  {g.label}
                </p>
                <ul role="group" aria-label={g.label}>
                  {g.items.map((item) => {
                    index += 1;
                    const i = index;
                    return (
                      <li
                        key={item.id}
                        id={`${listId}-${i}`}
                        role="option"
                        aria-selected={i === active}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          choose(item.id);
                        }}
                        className={`cursor-default rounded-control px-3 py-2 text-small ${
                          i === active ? "bg-sepia-wash text-ink" : "text-sepia"
                        }`}
                      >
                        {item.label}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.div>
  );
}
