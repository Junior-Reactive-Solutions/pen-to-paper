import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchGroup } from "@ptp/ui/motion";

interface Found {
  novels: { id: string; title: string }[];
  chapters: { id: string; title: string; bookTitle: string }[];
  poems: { id: string; title: string }[];
  ideas: { id: string; title: string }[];
}

const NOTHING = "Nothing found";
const IDLE = "Type to search your work";
const SIGN_IN = "Sign in to search your work";

function toGroups(f: Found): SearchGroup[] {
  const label = (t: string) => t || "Untitled";
  return [
    {
      label: "Novels",
      items: f.novels.map((n) => ({ id: `/library/${n.id}`, label: label(n.title) })),
    },
    {
      label: "Chapters",
      items: f.chapters.map((c) => ({
        id: `/studio/chapters/${c.id}`,
        label: `${label(c.title)} (${c.bookTitle})`,
      })),
    },
    {
      label: "Poems",
      items: f.poems.map((p) => ({ id: `/poems#${p.id}`, label: label(p.title) })),
    },
    {
      label: "Ideas",
      items: f.ideas.map((i) => ({ id: `/ideas#${i.id}`, label: label(i.title) })),
    },
  ].filter((g) => g.items.length > 0);
}

/** Searches the author's own work as they type, waiting a moment between keystrokes. */
export function useStudioSearch(delayMs = 250) {
  const [groups, setGroups] = useState<SearchGroup[]>([]);
  const [emptyText, setEmptyText] = useState(IDLE);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const controller = useRef<AbortController>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      controller.current?.abort();
    },
    [],
  );

  const onQueryChange = useCallback(
    (query: string) => {
      clearTimeout(timer.current);
      controller.current?.abort();
      const q = query.trim();
      if (!q) {
        setGroups([]);
        setEmptyText(IDLE);
        return;
      }
      timer.current = setTimeout(async () => {
        const abort = new AbortController();
        controller.current = abort;
        try {
          const res = await fetch(`/api/studio/search?q=${encodeURIComponent(q)}`, {
            signal: abort.signal,
          });
          if (res.status === 401 || res.status === 503) {
            setGroups([]);
            setEmptyText(SIGN_IN);
            return;
          }
          if (!res.ok) throw new Error("search failed");
          const found = toGroups((await res.json()) as Found);
          setGroups(found);
          setEmptyText(NOTHING);
        } catch (err) {
          if (abort.signal.aborted) return;
          void err;
          setGroups([]);
          setEmptyText("Search is unavailable right now");
        }
      }, delayMs);
    },
    [delayMs],
  );

  return { groups, emptyText, onQueryChange };
}
