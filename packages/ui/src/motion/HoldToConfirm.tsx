import { Check } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Icon } from "../Icon";
import { snappy } from "./springs";
import { useReducedMotion } from "./prefs";

interface HoldToConfirmProps {
  /** What the action does, lower case: "delete", "publish". Shown on the button. */
  label: string;
  onConfirm: () => void;
  /** Hold time in milliseconds. */
  duration?: number;
}

/** How far a finger or pointer may wander off the button before the hold is dropped. */
const SLOP = 28;

/**
 * Press and hold to confirm a weighty action. Ink soaks across; releasing early drains it.
 * The button never lets the browser select its words, open a long-press menu or start a drag,
 * so holding it is only ever a hold. Finishing answers with a pulse and a small buzz.
 */
export function HoldToConfirm({ label, onConfirm, duration = 1200 }: HoldToConfirmProps) {
  const reduced = useReducedMotion();
  const hintId = useId();
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const [pulse, setPulse] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      clearTimeout(reset.current);
    },
    [],
  );

  function complete() {
    setHolding(false);
    setDone(true);
    setPulse((n) => n + 1);
    if (typeof navigator !== "undefined") navigator.vibrate?.(12);
    onConfirm();
    reset.current = setTimeout(() => setDone(false), 1200);
  }

  function start() {
    if (holding || done) return;
    // A hold must never turn into selected text.
    if (typeof window !== "undefined") window.getSelection?.()?.removeAllRanges();
    setHolding(true);
    timer.current = setTimeout(complete, duration);
  }

  function cancel() {
    clearTimeout(timer.current);
    setHolding(false);
  }

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return;
    // Keep every later move and the release, even if the finger drifts a little.
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Not every environment can capture; the leave check below still works.
    }
    start();
  }

  function onPointerMove(e: PointerEvent<HTMLButtonElement>) {
    if (!holding) return;
    const r = e.currentTarget.getBoundingClientRect();
    const outside =
      e.clientX < r.left - SLOP ||
      e.clientX > r.right + SLOP ||
      e.clientY < r.top - SLOP ||
      e.clientY > r.bottom + SLOP;
    if (r.width > 0 && outside) cancel();
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      start();
    }
  }

  function onKeyUp(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === " " || e.key === "Enter") cancel();
  }

  const filled = holding || done;
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        aria-describedby={hintId}
        data-state={done ? "done" : holding ? "holding" : "idle"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onClick={(e) => e.preventDefault()}
        className="relative min-h-11 cursor-pointer touch-none select-none overflow-hidden rounded-control border border-danger px-5 py-2.5 text-small font-medium text-danger [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] [-webkit-user-select:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 origin-left bg-ink"
          initial={false}
          animate={{ scaleX: filled ? 1 : 0 }}
          transition={
            holding
              ? { duration: reduced ? 0.01 : duration / 1000, ease: "linear" }
              : reduced
                ? { duration: 0.01 }
                : snappy
          }
        />
        <span
          className={`pointer-events-none relative flex items-center justify-center gap-2 ${filled ? "text-paper" : ""}`}
        >
          {done && <Icon icon={Check} size="sm" />}
          {done ? "Done" : label.charAt(0).toUpperCase() + label.slice(1)}
        </span>
        {pulse > 0 && !reduced && (
          <motion.span
            key={pulse}
            aria-hidden="true"
            data-testid="confirm-pulse"
            className="pointer-events-none absolute inset-0 rounded-control border-2 border-paper"
            initial={{ opacity: 0.9, scale: 1 }}
            animate={{ opacity: 0, scale: 1.18 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
          />
        )}
      </button>
      <span id={hintId} className="sr-only">
        Press and hold to {label}
      </span>
      <button
        type="button"
        onClick={onConfirm}
        className="sr-only focus:not-sr-only focus:rounded-control focus:border focus:border-sepia-line focus:px-3 focus:py-1 focus:text-caption focus:text-sepia"
      >
        Confirm {label} without holding
      </button>
    </span>
  );
}
