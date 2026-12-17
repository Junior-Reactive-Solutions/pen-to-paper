import { X } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { formatCombo, isMacPlatform, type Shortcut, type ShortcutGroup } from "../lib/shortcuts";

const GROUPS: ShortcutGroup[] = ["General", "Navigate", "Writing"];

interface Props {
  open: boolean;
  onClose: () => void;
  shortcuts: readonly Shortcut[];
}

export function ShortcutSheet({ open, onClose, shortcuts }: Props) {
  const mac = isMacPlatform();
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => returnTo.current?.focus?.();
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcut-title"
            className="thin-scroll max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-window border border-sepia-line bg-page p-6 shadow-window"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                onClose();
              }
              // Keep focus inside the sheet; the close button is its only control.
              if (e.key === "Tab") {
                e.preventDefault();
                closeRef.current?.focus();
              }
            }}
          >
            <div className="mb-1 flex items-start justify-between gap-4">
              <h2
                id="shortcut-title"
                className="font-heading text-2xl font-semibold italic text-ink"
              >
                Keyboard shortcuts
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close shortcuts"
                className="grid size-9 place-items-center rounded-control text-sepia hover:bg-sepia-wash focus-visible:outline-2 focus-visible:outline-ink"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <p className="mb-5 text-sm text-sepia-muted">
              Copy, cut, paste, select all, undo, redo and find always work the way you expect.
              Nothing here changes them.
            </p>

            {GROUPS.map((group) => {
              const items = shortcuts.filter((s) => s.group === group);
              if (items.length === 0) return null;
              return (
                <section key={group} className="mb-5 last:mb-0">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-sepia-muted">
                    {group}
                  </h3>
                  <ul className="divide-y divide-sepia-line/70">
                    {items.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-4 py-2">
                        <span className="text-sm text-sepia">
                          {s.label}
                          {!s.run && <span className="ml-2 text-xs text-sepia-muted">soon</span>}
                        </span>
                        <span className="flex shrink-0 gap-1">
                          {formatCombo(s.keys, mac).map((k) => (
                            <kbd
                              key={k}
                              className="min-w-6 rounded-md border border-sepia-line bg-paper px-1.5 py-0.5 text-center font-sans text-xs font-medium text-ink"
                            >
                              {k}
                            </kbd>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
