import { Check } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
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

/** Press and hold to confirm a weighty action. Ink soaks across; releasing early drains it. */
export function HoldToConfirm({ label, onConfirm, duration = 1200 }: HoldToConfirmProps) {
  const reduced = useReducedMotion();
  const hintId = useId();
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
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
    if (typeof navigator !== "undefined") navigator.vibrate?.(12);
    onConfirm();
    reset.current = setTimeout(() => setDone(false), 1200);
  }

  function start() {
    if (holding || done) return;
    setHolding(true);
    timer.current = setTimeout(complete, duration);
  }

  function cancel() {
    clearTimeout(timer.current);
    setHolding(false);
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
        onPointerDown={start}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onClick={(e) => e.preventDefault()}
        className="relative overflow-hidden rounded-control border border-danger px-4 py-2 text-small font-medium text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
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
        <span className={`relative flex items-center gap-2 ${filled ? "text-paper" : ""}`}>
          {done && <Icon icon={Check} size="sm" />}
          {done ? "Done" : label.charAt(0).toUpperCase() + label.slice(1)}
        </span>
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
