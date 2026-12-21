import { ShareFat } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { lazy, Suspense, useState } from "react";
import { BTN } from "../features/ui";
import type { ShareItem } from "./card";

const ShareSheet = lazy(() => import("./ShareSheet").then((m) => ({ default: m.ShareSheet })));

/** The Share button on a novel or poem. The share window loads only when first opened. */
export function ShareButton({ item }: { item: ShareItem }) {
  const [open, setOpen] = useState(false);
  // The item is taken when the window opens, so the card is not redrawn on every page render.
  const [snap, setSnap] = useState<ShareItem | null>(null);
  return (
    <>
      <button
        type="button"
        className={BTN}
        onClick={() => {
          setSnap(item);
          setOpen(true);
        }}
      >
        <Icon icon={ShareFat} />
        Share
      </button>
      {snap && (
        <Suspense fallback={null}>
          <ShareSheet item={snap} open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
