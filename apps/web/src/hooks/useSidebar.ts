import { useCallback, useEffect, useState } from "react";

const KEY = "ptp-sidebar";

function initial(): boolean {
  try {
    return localStorage.getItem(KEY) !== "closed";
  } catch {
    return true;
  }
}

/** Sidebar open or closed, remembered on this device. */
export function useSidebar() {
  const [open, setOpen] = useState(initial);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, open ? "open" : "closed");
    } catch {
      // Storage can be blocked; the sidebar still works for this visit.
    }
  }, [open]);

  const toggle = useCallback(() => setOpen((v) => !v), []);
  return { open, toggle };
}
