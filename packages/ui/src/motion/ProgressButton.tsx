import { Check } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../Icon";
import { snappy } from "./springs";
import { useReducedMotion } from "./prefs";

type Phase = "idle" | "working" | "done" | "error";

interface ProgressButtonProps {
  /** Idle label, for example "Save now" or "Upload cover". */
  label: string;
  /** Present participle for announcements, for example "Saving". */
  workingLabel?: string;
  /** Run the work. Call report(0..100) to show real progress. Reject to show the error state. */
  onAction: (report: (percent: number) => void) => Promise<void>;
}

/** Contracts into a pill, fills with ink as work progresses, then shows a check. */
export function ProgressButton({ label, workingLabel = "Working", onAction }: ProgressButtonProps) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("idle");
  const [percent, setPercent] = useState(0);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(reset.current), []);

  async function run() {
    if (phase === "working") return;
    clearTimeout(reset.current);
    setPhase("working");
    setPercent(0);
    try {
      await onAction((p) => setPercent(Math.max(0, Math.min(100, p))));
      setPercent(100);
      setPhase("done");
      reset.current = setTimeout(() => setPhase("idle"), 1200);
    } catch {
      setPhase("error");
    }
  }

  const message =
    phase === "working"
      ? `${workingLabel} ${Math.round(percent)} percent`
      : phase === "done"
        ? `${label} complete`
        : phase === "error"
          ? `${label} failed`
          : "";

  return (
    <>
      <motion.button
        type="button"
        data-phase={phase}
        aria-busy={phase === "working"}
        onClick={run}
        animate={phase === "error" && !reduced ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className="relative inline-flex h-10 min-w-28 items-center justify-center overflow-hidden rounded-full bg-ink px-5 text-small font-medium text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {phase === "working" ? (
          <span className="block h-1.5 w-24 overflow-hidden rounded-full bg-paper/30">
            <motion.span
              className="block h-full origin-left rounded-full bg-paper"
              initial={false}
              animate={{ scaleX: percent / 100 }}
              transition={reduced ? { duration: 0.01 } : snappy}
            />
          </span>
        ) : phase === "done" ? (
          <Icon icon={Check} />
        ) : phase === "error" ? (
          "Retry"
        ) : (
          label
        )}
      </motion.button>
      <span role="status" className="sr-only">
        {message}
      </span>
    </>
  );
}
