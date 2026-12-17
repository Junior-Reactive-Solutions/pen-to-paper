import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

export interface MotionPrefs {
  /** Force reduced motion on or off. Left undefined, the system setting decides. */
  reduced?: boolean;
  /** Force a coarse (touch) pointer on or off. Left undefined, the system decides. */
  coarse?: boolean;
}

const Ctx = createContext<MotionPrefs>({});

/** Lets Storybook and tests force a preference; the app leaves it unset. */
export function MotionPrefsProvider({
  value,
  children,
}: {
  value: MotionPrefs;
  children: ReactNode;
}) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function useMatch(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => (typeof window.matchMedia === "function" ? window.matchMedia(query).matches : false),
    () => false,
  );
}

export function useReducedMotion(): boolean {
  const forced = useContext(Ctx).reduced;
  const system = useMatch("(prefers-reduced-motion: reduce)");
  return forced ?? system;
}

export function useCoarsePointer(): boolean {
  const forced = useContext(Ctx).coarse;
  const system = useMatch("(pointer: coarse)");
  return forced ?? system;
}
