import { X } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { useMediaQuery, WIDE } from "../hooks/useMediaQuery";

const FOCUSABLE =
  'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}

/** The one dialog: a centred card from 768px up, a bottom sheet on phones. */
export function Sheet({ open, onClose, title, description, children }: SheetProps) {
  const wide = useMediaQuery(WIDE);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const drag = useDragControls();

  useEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    return () => returnTo.current?.focus?.();
  }, [open]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`fixed inset-0 z-50 flex bg-scrim backdrop-blur-[3px] ${wide ? "items-center justify-center p-4" : "items-end"}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={onKeyDown}
            className={`thin-scroll w-full overflow-y-auto border border-sepia-line bg-page shadow-window ${
              wide
                ? "max-h-[85dvh] max-w-lg rounded-window p-6"
                : "max-h-[90dvh] rounded-t-window px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            }`}
            // On a phone the sheet can be pulled down from its handle. It resists like rubber past the
            // top, follows the finger down, and lets go if pulled far or flicked.
            drag={wide ? false : "y"}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.06, bottom: 0.7 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose();
            }}
            initial={wide ? { opacity: 0, scale: 0.96, y: 8 } : { y: "100%" }}
            animate={wide ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={wide ? { opacity: 0, scale: 0.98 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 500, damping: 32, delay: 0.03 }}
          >
            {!wide && (
              <div
                aria-hidden="true"
                data-testid="sheet-handle"
                onPointerDown={(e) => drag.start(e)}
                className="-mx-5 -mt-3 mb-1 grid h-9 cursor-grab touch-none place-items-center active:cursor-grabbing"
              >
                <span className="h-1 w-10 rounded-full bg-sepia-line" />
              </div>
            )}
            <div className="mb-1 flex items-start justify-between gap-4">
              <h2 id={titleId} className="font-heading text-heading font-semibold italic text-ink">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title.toLowerCase()}`}
                className="grid size-11 shrink-0 place-items-center rounded-control text-sepia hover:bg-sepia-wash"
              >
                <Icon icon={X} />
              </button>
            </div>
            {description && <p className="mb-5 text-small text-sepia-muted">{description}</p>}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: 0.1, ease: "easeOut" }}
            >
              {children}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
