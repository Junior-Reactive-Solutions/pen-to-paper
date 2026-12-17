import { useEffect, useRef, useState } from "react";

export type AutosaveState = "idle" | "saving" | "saved" | "error";

/**
 * Calls `save(value)` shortly after `value` stops changing, and once more when the page is left,
 * so small texts (notes, synopses) are never lost to a closed tab. The first value is not saved.
 */
export function useAutosave<T>(value: T, save: (v: T) => Promise<unknown>, delayMs = 800) {
  const [state, setState] = useState<AutosaveState>("idle");
  const first = useRef(true);
  const pending = useRef<{ v: T } | null>(null);
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });

  async function flush() {
    const job = pending.current;
    if (!job) return;
    pending.current = null;
    setState("saving");
    try {
      await saveRef.current(job.v);
      setState(pending.current ? "saving" : "saved");
    } catch {
      pending.current ??= job;
      setState("error");
    }
  }

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    pending.current = { v: value };
    const t = setTimeout(() => void flush(), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  useEffect(() => {
    const leave = () => void flush();
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);

  return { state, retry: () => void flush() };
}

export const autosaveText = (s: AutosaveState) =>
  s === "saving"
    ? "Saving"
    : s === "saved"
      ? "Saved"
      : s === "error"
        ? "Could not save. Retrying on your next change"
        : "";
