import { useEffect, useRef } from "react";
import { assertSafe, isMacPlatform, resolveShortcut, type Shortcut } from "../lib/shortcuts";

/** Listens for the given shortcuts on the whole window. Essential shortcuts are never touched. */
export function useShortcuts(shortcuts: readonly Shortcut[]) {
  const latest = useRef(shortcuts);

  useEffect(() => {
    latest.current = shortcuts;
    assertSafe(shortcuts);
  }, [shortcuts]);

  useEffect(() => {
    const mac = isMacPlatform();
    function onKeyDown(e: KeyboardEvent) {
      const hit = resolveShortcut(e, latest.current, mac);
      if (!hit) return;
      e.preventDefault();
      hit.run?.();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
