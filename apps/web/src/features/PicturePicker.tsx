import { ImageSquare, UploadSimple } from "@phosphor-icons/react";
import { Icon } from "@ptp/ui/Icon";
import { useId, useState } from "react";

interface PicturePickerProps {
  /** The name for screen readers and tests, for example "Cover picture". */
  label: string;
  /** The picture in use now, shown as a small preview. */
  currentUrl?: string;
  /** Called with the chosen file. Throw to show a message under the control. */
  onPick: (file: File) => Promise<void>;
  /** Words under the title, for example what the picture is used for. */
  hint?: string;
}

/**
 * A big, plainly labelled place to add a picture: a dashed card with an icon, a clear action
 * ("Choose a picture"), drag and drop, and a preview of the current one. The real file input
 * sits inside, so keyboards and screen readers use it as usual.
 */
export function PicturePicker({ label, currentUrl, onPick, hint }: PicturePickerProps) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");

  async function take(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      await onPick(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  // Sized by its own width: beside a form it is narrow even on a wide screen.
  return (
    <div className="@container">
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void take(e.dataTransfer.files[0]);
        }}
        className={`flex min-h-24 cursor-pointer items-center gap-4 rounded-card border-2 border-dashed p-4 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink ${
          over ? "border-ink bg-sepia-wash" : "border-sepia hover:border-ink hover:bg-sepia-wash"
        }`}
      >
        {currentUrl ? (
          <img
            src={currentUrl}
            alt=""
            className="h-16 w-12 shrink-0 rounded-control border border-sepia-line object-cover"
          />
        ) : (
          <span className="grid size-12 shrink-0 place-items-center rounded-control bg-ink text-paper">
            <Icon icon={ImageSquare} size="lg" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold text-ink">
            {busy ? "Adding your picture" : currentUrl ? "Change the picture" : "Choose a picture"}
          </span>
          <span className="mt-0.5 block text-caption text-sepia">
            {hint ?? "From your device. Drop one here, or tap to browse."} PNG, JPEG or WebP, up to
            8 MB.
          </span>
        </span>
        <span className="hidden shrink-0 items-center gap-1.5 rounded-control bg-ink px-3 py-2 text-small font-medium text-paper @md:flex">
          <Icon icon={UploadSimple} size="sm" />
          Browse
        </span>
        <input
          id={id}
          type="file"
          aria-label={label}
          accept="image/png,image/jpeg,image/webp"
          disabled={busy}
          className="sr-only"
          onChange={(e) => {
            void take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      {error && (
        <p role="alert" className="mt-2 text-small text-ink">
          {error}
        </p>
      )}
    </div>
  );
}
