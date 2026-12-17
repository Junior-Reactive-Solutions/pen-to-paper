export type ReaderTheme = "paper" | "sepia" | "night";
export type ReaderSize = 0 | 1 | 2 | 3;

export interface ReaderPrefs {
  theme: ReaderTheme;
  size: ReaderSize;
}
export const DEFAULT_PREFS: ReaderPrefs = { theme: "paper", size: 1 };
/** Reading sizes in rem; the measure (line length) stays near 66 characters at every size. */
export const SIZES = ["1.0625rem", "1.1875rem", "1.3125rem", "1.5rem"] as const;
const PREFS_KEY = "ptp-reader";
const progressKey = (slug: string) => `ptp-progress:${slug}`;

export function normalisePrefs(raw: unknown): ReaderPrefs {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const theme =
    o.theme === "sepia" || o.theme === "night" || o.theme === "paper"
      ? o.theme
      : DEFAULT_PREFS.theme;
  const size =
    o.size === 0 || o.size === 1 || o.size === 2 || o.size === 3 ? o.size : DEFAULT_PREFS.size;
  return { theme, size };
}

export function loadPrefs(): ReaderPrefs {
  try {
    return normalisePrefs(JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null"));
  } catch {
    return DEFAULT_PREFS;
  }
}
export function savePrefs(p: ReaderPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    /* A reader who blocks storage just starts fresh next time. */
  }
}

export interface Progress {
  chapterId: string;
  /** 0 to 1, how far down the chapter. */
  at: number;
}
export function readProgress(slug: string): Progress | null {
  try {
    const o = JSON.parse(
      localStorage.getItem(progressKey(slug)) ?? "null",
    ) as Partial<Progress> | null;
    if (o && typeof o.chapterId === "string" && typeof o.at === "number")
      return { chapterId: o.chapterId, at: Math.min(Math.max(o.at, 0), 1) };
  } catch {
    /* ignore */
  }
  return null;
}
export function saveProgress(slug: string, p: Progress) {
  try {
    localStorage.setItem(progressKey(slug), JSON.stringify(p));
  } catch {
    /* ignore */
  }
}

/** The data-scope a reading theme uses: Night is Lamplight, the others are Paper (Sepia adds a tinted page). */
export const scopeOf = (t: ReaderTheme) => (t === "night" ? "dark" : "light");
