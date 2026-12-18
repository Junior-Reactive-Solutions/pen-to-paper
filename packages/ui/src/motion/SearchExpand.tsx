import { MagnifyingGlass, X } from "@phosphor-icons/react";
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
  /** Words in the empty field. */
  placeholder?: string;
  /** Show the word "Search" beside the magnifier, so the control is easy to spot on a phone. */
  labelled?: boolean;
  /** True while an answer is on its way, so the panel shows it at once instead of sitting blank. */
  busy?: boolean;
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
  placeholder = "Search your library",
  labelled = false,
  busy = false,
}: SearchExpandProps) {
  const reduced = useReducedMotion();
  const listId = useId();
  const [innerOpen, setInnerOpen] = useState(false);
  const open = alwaysOpen || (openProp ?? innerOpen);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const trigger = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(false);

  // Narrowing to one kind of result keeps the list short; "All" is always one tap away.
  const [only, setOnly] = useState<string | null>(null);
  const picked = only && groups.some((g) => g.label === only) ? only : null;
  const shown = useMemo(
    () => (picked ? groups.filter((g) => g.label === picked) : groups),
    [groups, picked],
  );
  const flat = useMemo(() => shown.flatMap((g) => g.items), [shown]);

  function setOpen(next: boolean) {
    setInnerOpen(next);
    onOpenChange?.(next);
  }

  useEffect(() => {
    if (wasOpen.current && !open) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);

  // A tap or click anywhere else folds the field away again.
  useEffect(() => {
    if (!open || alwaysOpen) return;
    const away = (e: PointerEvent) => {
      if (box.current && e.target instanceof Node && !box.current.contains(e.target)) close();
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open, alwaysOpen]);

  function close() {
    setOnly(null);
    setQuery("");
    setActive(-1);
    onQueryChange?.("");
    setOpen(false);
  }

  function clear() {
    setQuery("");
    setActive(-1);
    onQueryChange?.("");
    input.current?.focus();
  }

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
      close();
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
        className={
          labelled
            ? "flex h-10 items-center gap-2 rounded-full bg-sepia-wash px-4 text-small font-medium text-sepia hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
            : "grid size-11 place-items-center rounded-control text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-ink"
        }
      >
        <Icon icon={MagnifyingGlass} size={labelled ? "md" : "lg"} />
        {labelled && <span aria-hidden="true">Search</span>}
      </button>
    );
  }

  let index = -1;
  return (
    <motion.div
      ref={box}
      className="relative"
      initial={reduced ? false : { width: 44 }}
      animate={{ width: "min(20rem, calc(100vw - 3rem))" }}
      transition={reduced ? { duration: 0.01 } : cute}
    >
      <div className="flex h-11 items-center gap-2 rounded-control bg-sepia-wash px-3">
        <Icon icon={MagnifyingGlass} size="md" />
        <input
          ref={input}
          autoFocus
          role="combobox"
          aria-label="Search"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(-1);
            onQueryChange?.(e.target.value);
          }}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-small text-ink outline-none placeholder:text-sepia-muted"
        />
        {(!alwaysOpen || query) && (
          <button
            type="button"
            aria-label={alwaysOpen ? "Clear search" : "Close search"}
            onClick={alwaysOpen ? clear : close}
            className="-mr-1.5 grid size-8 shrink-0 place-items-center rounded-full text-sepia hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            <Icon icon={X} size="sm" />
          </button>
        )}
      </div>
      {placement === "above" && !alwaysOpen && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 bg-scrim backdrop-blur-[2px]"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reduced ? 0 : 0.15 }}
        />
      )}
      <motion.div
        className={`thin-scroll z-50 overflow-y-auto overscroll-contain rounded-card border border-sepia-line bg-page p-2 shadow-window ${
          alwaysOpen
            ? "mt-2 max-h-[min(55dvh,26rem)]"
            : placement === "above"
              ? "fixed inset-x-3 bottom-24 mx-auto max-h-[min(62dvh,30rem)] max-w-xl"
              : "absolute inset-x-0 top-full mt-2 max-h-[min(70dvh,30rem)]"
        }`}
        initial={
          reduced
            ? false
            : {
                clipPath:
                  placement === "above" && !alwaysOpen ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)",
              }
        }
        animate={{ clipPath: "inset(0 0 0 0)" }}
        transition={{ duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {groups.length > 1 && (
          <div
            role="group"
            aria-label="Show"
            className="mb-1 flex flex-wrap gap-1.5 px-1 pt-1 pb-2"
          >
            {[null, ...groups.map((g) => g.label)].map((label) => (
              <button
                key={label ?? "all"}
                type="button"
                aria-pressed={picked === label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOnly(label);
                  setActive(-1);
                }}
                className={`min-h-9 rounded-full px-3.5 text-caption font-medium ${
                  picked === label ? "bg-ink text-paper" : "bg-sepia-wash text-sepia hover:text-ink"
                }`}
              >
                {label ?? "All"}
              </button>
            ))}
          </div>
        )}
        {flat.length === 0 ? (
          busy ? (
            <div role="status" aria-label="Searching" className="grid gap-2 p-2">
              {[0, 1, 2].map((n) => (
                <span key={n} className="h-9 animate-pulse rounded-control bg-sepia-wash" />
              ))}
            </div>
          ) : (
            <p className="px-3 py-3 text-small text-sepia-muted">{emptyText}</p>
          )
        ) : (
          <ul id={listId} role="listbox" aria-label="Results">
            {shown.map((g) => (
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
                        className={`flex min-h-11 cursor-default items-center rounded-control px-3 py-2 text-small ${
                          i === active ? "bg-sepia-wash text-ink" : "text-sepia hover:bg-sepia-wash"
                        }`}
                      >
                        <span className="min-w-0 break-words">{item.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </motion.div>
    </motion.div>
  );
}
