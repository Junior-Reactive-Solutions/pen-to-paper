import { ClockCounterClockwise } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Sheet } from "../shell/Sheet";
import { api } from "../lib/http";
import { BTN, Problem } from "./ui";

interface Rev {
  id: string;
  reason: string;
  title: string;
  words: number;
  createdAt: string;
}

const REASON: Record<string, string> = {
  finished: "When you finished it",
  autosave: "Saved along the way",
  "before-restore": "Before an earlier restore",
};

/** Earlier copies of a chapter. Restoring keeps the current text first, so it can be undone. */
export function HistorySheet({
  sectionId,
  onRestored,
}: {
  sectionId: string;
  onRestored: () => void;
}) {
  const [open, setOpen] = useState(false);
  const revs = useQuery({
    queryKey: ["revisions", sectionId],
    queryFn: () => api<Rev[]>(`/studio/sections/${sectionId}/revisions`),
    enabled: open,
    staleTime: 0,
  });
  const [error, setError] = useState<unknown>();

  async function restore(id: string) {
    try {
      await api(`/studio/sections/${sectionId}/revisions/${id}/restore`, { method: "POST" });
      setOpen(false);
      onRestored();
    } catch (e) {
      setError(e);
    }
  }

  return (
    <>
      <button type="button" className={BTN} onClick={() => setOpen(true)}>
        <Icon icon={ClockCounterClockwise} />
        History
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Earlier copies"
        description="Bring one back; today's text is kept first."
      >
        {revs.isPending && (
          <p aria-busy="true" className="text-body text-sepia">
            Looking back…
          </p>
        )}
        {revs.isError && <Problem error={revs.error} />}
        {error != null && <Problem error={error} />}
        {revs.data?.length === 0 && (
          <p className="text-body text-sepia">
            No earlier copies yet. One is kept each time you finish the chapter.
          </p>
        )}
        <ul className="divide-y divide-sepia-line">
          {revs.data?.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 py-3">
              <span>
                <span className="block text-body text-ink">{REASON[r.reason] ?? r.reason}</span>
                <span className="text-caption text-sepia">
                  {new Date(r.createdAt).toLocaleString()} · {r.words.toLocaleString()} words
                </span>
              </span>
              <button type="button" className={BTN} onClick={() => void restore(r.id)}>
                Restore
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
