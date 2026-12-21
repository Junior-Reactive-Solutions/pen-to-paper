import { DownloadSimple, LinkSimple, ShareFat } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { useEffect, useState } from "react";
import { BTN, BTN_PRIMARY } from "../features/ui";
import { Sheet } from "../shell/Sheet";
import {
  BACKGROUNDS,
  cardPalette,
  fileName,
  shareText,
  type BackgroundId,
  type ShareItem,
} from "./card";
import { drawCard } from "./draw";

interface Preview {
  bg: BackgroundId;
  blob: Blob;
  src: string;
}

const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError";

/**
 * Shows the card that will be shared, lets the reader change its background, then shares the
 * picture and the link together. Where a browser cannot share pictures, it saves the picture and
 * copies the link instead.
 */
export function ShareSheet({
  item,
  open,
  onClose,
}: {
  item: ShareItem;
  open: boolean;
  onClose: () => void;
}) {
  const [bg, setBg] = useState<BackgroundId>("paper");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [failed, setFailed] = useState<BackgroundId | null>(null);
  const [note, setNote] = useState("");
  const [average, setAverage] = useState(item.average);

  useEffect(() => {
    if (!open) return;
    let live = true;
    drawCard(item, bg).then(
      ({ blob, average: measured }) => {
        if (!live) return;
        if (measured) setAverage(measured);
        setPreview({ bg, blob, src: URL.createObjectURL(blob) });
      },
      () => live && setFailed(bg),
    );
    return () => {
      live = false;
    };
  }, [item, bg, open]);

  // Each drawn picture is released when the next one replaces it, or when the window goes.
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.src);
    },
    [preview],
  );

  const ready = preview?.bg === bg ? preview : null;
  const text = shareText(item);
  const file = () => (ready ? new File([ready.blob], fileName(item), { type: "image/png" }) : null);

  function save() {
    if (!ready) return;
    const a = document.createElement("a");
    a.href = ready.src;
    a.download = fileName(item);
    a.click();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(item.url);
      return true;
    } catch {
      return false;
    }
  }

  async function share() {
    const f = file();
    try {
      if (f && navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], title: item.title, text });
        return;
      }
    } catch (e) {
      if (isAbort(e)) return;
    }
    // No picture sharing here: keep both by saving the picture and copying the link.
    save();
    setNote((await copy()) ? "Picture saved and link copied." : "Picture saved.");
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Share"
      description="Choose a background, then share the picture and the link together."
    >
      <div className="grid gap-4">
        <div className="mx-auto aspect-[9/16] w-full max-w-[15rem] overflow-hidden rounded-card bg-sepia-wash shadow-card md:max-w-[16rem]">
          {ready ? (
            <img
              src={ready.src}
              alt={`Share card for ${item.title || "Untitled"}`}
              className="size-full object-cover"
              data-testid="share-preview"
            />
          ) : (
            <p
              aria-busy={failed !== bg}
              className="grid size-full place-items-center p-4 text-center text-small text-sepia"
            >
              {failed === bg
                ? "The card could not be drawn. You can still copy the link."
                : "Drawing the card…"}
            </p>
          )}
        </div>

        <div role="radiogroup" aria-label="Background" className="flex justify-center gap-2">
          {BACKGROUNDS.map((b) => {
            const pal = cardPalette(b.id, average ?? item.plain.fill);
            const on = b.id === bg;
            return (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setBg(b.id)}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-small focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  on
                    ? "border-ink bg-ink text-paper"
                    : "border-sepia-line bg-page text-ink hover:bg-sepia-wash"
                }`}
              >
                <span
                  aria-hidden
                  className="size-4 rounded-full border border-sepia-line"
                  style={{ background: `linear-gradient(180deg, ${pal.top}, ${pal.bottom})` }}
                />
                {b.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            className={`${BTN_PRIMARY} justify-center`}
            disabled={!ready}
            onClick={() => void share()}
          >
            <Icon icon={ShareFat} />
            Share
          </button>
          <button
            type="button"
            className={`${BTN} justify-center`}
            onClick={() =>
              void copy().then((ok) => setNote(ok ? "Link copied." : "Could not copy the link."))
            }
          >
            <Icon icon={LinkSimple} />
            Copy link
          </button>
          <button
            type="button"
            className={`${BTN} justify-center`}
            disabled={!ready}
            onClick={save}
          >
            <Icon icon={DownloadSimple} />
            Save
          </button>
        </div>
        <p role="status" className="min-h-5 text-center text-small text-sepia">
          {note}
        </p>
      </div>
    </Sheet>
  );
}
