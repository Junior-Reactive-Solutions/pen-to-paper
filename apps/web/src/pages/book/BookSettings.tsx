import { HoldToConfirm, ProgressButton } from "@ptp/ui/motion";
import { useState } from "react";
import { useNavigate } from "react-router";
import { BOOK_STATUSES } from "@ptp/shared";
import { COVER_CLOTHS, COVER_ORNAMENTS, Cover } from "../../features/Cover";
import { BTN, FIELD } from "../../features/ui";
import { api, ApiError } from "../../lib/http";
import { useAction } from "../../lib/studio";
import type { BookDetail, CoverStyle } from "../../lib/types";

interface Signed {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

/** Sends the picture straight to Cloudinary with a signature from our API. Rejects with a plain message. */
export async function uploadCover(file: File): Promise<string> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type))
    throw new Error("Choose a PNG, JPEG or WebP picture.");
  if (file.size > 8 * 1024 * 1024)
    throw new Error("That picture is over 8 MB. Choose a smaller one.");
  let signed: Signed;
  try {
    signed = await api<Signed>("/studio/uploads/sign", { method: "POST" });
  } catch (e) {
    if (e instanceof ApiError && e.status === 503)
      throw new Error("Cover uploads are not set up yet. A made cover is used until then.", {
        cause: e,
      });
    throw e;
  }
  const form = new FormData();
  form.set("file", file);
  form.set("api_key", signed.apiKey);
  form.set("timestamp", String(signed.timestamp));
  form.set("folder", signed.folder);
  form.set("signature", signed.signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("The picture could not be uploaded. Try again.");
  const data = (await res.json()) as { secure_url?: string };
  if (!data.secure_url) throw new Error("The picture could not be uploaded. Try again.");
  return data.secure_url;
}

const labelOf = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function BookSettings({ book }: { book: BookDetail }) {
  const navigate = useNavigate();
  const [f, setF] = useState({
    title: book.title,
    subtitle: book.subtitle ?? "",
    logline: book.logline ?? "",
    blurb: book.blurb ?? "",
    genre: book.genre ?? "",
    status: book.status,
  });
  const [cover, setCover] = useState<CoverStyle>(book.coverStyle ?? {});
  const [uploadError, setUploadError] = useState("");
  const save = useAction(
    () =>
      api(`/studio/books/${book.id}`, {
        method: "PATCH",
        body: {
          title: f.title.trim() || book.title,
          subtitle: f.subtitle.trim() || null,
          logline: f.logline.trim() || null,
          blurb: f.blurb.trim() || null,
          genre: f.genre.trim() || null,
          status: f.status,
          coverStyle: cover,
        },
      }),
    [["book", book.id], ["books"]],
  );
  const remove = useAction(
    () => api(`/studio/books/${book.id}`, { method: "DELETE" }),
    [["books"], ["trash"]],
  );
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: e.target.value });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_16rem]">
      <div className="space-y-4">
        {(
          [
            ["title", "Title", false],
            ["subtitle", "Subtitle", false],
            ["genre", "Genre", false],
            ["logline", "Logline (one sentence)", false],
            ["blurb", "Back-cover blurb", true],
          ] as const
        ).map(([k, label, multi]) => (
          <label key={k} className="block text-small text-sepia">
            {label}
            {multi ? (
              <textarea value={f[k]} onChange={set(k)} rows={5} className={`${FIELD} mt-1`} />
            ) : (
              <input value={f[k]} onChange={set(k)} className={`${FIELD} mt-1`} />
            )}
          </label>
        ))}
        <label className="block text-small text-sepia">
          Status
          <select value={f.status} onChange={set("status")} className={`${FIELD} mt-1`}>
            {BOOK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {labelOf(s)}
              </option>
            ))}
          </select>
        </label>
        <ProgressButton
          label="Save details"
          workingLabel="Saving"
          onAction={async () => {
            await save.mutateAsync();
          }}
        />
      </div>

      <aside className="space-y-4">
        <div className="@container w-40">
          <Cover title={f.title} subtitle={f.subtitle} style={cover} />
        </div>
        <fieldset>
          <legend className="text-small text-sepia">Cloth</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {COVER_CLOTHS.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={cover.kind !== "image" && cover.cloth === c}
                onClick={() => setCover({ ...cover, kind: "cloth", cloth: c })}
                className={`${BTN} aria-pressed:bg-sepia-wash`}
              >
                {labelOf(c)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-small text-sepia">Ornament</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {COVER_ORNAMENTS.map((o) => (
              <button
                key={o}
                type="button"
                aria-pressed={cover.ornament === o}
                onClick={() => setCover({ ...cover, kind: "cloth", ornament: o })}
                className={`${BTN} aria-pressed:bg-sepia-wash`}
              >
                {labelOf(o)}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="block text-small text-sepia">
            Cover picture
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="mt-1 block w-full text-small"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploadError("");
                try {
                  setCover({ kind: "image", url: await uploadCover(file) });
                } catch (err) {
                  setUploadError(err instanceof Error ? err.message : "Upload failed.");
                }
              }}
            />
          </label>
          {uploadError && (
            <p role="alert" className="mt-1 text-caption text-sepia">
              {uploadError}
            </p>
          )}
        </div>
        <div className="border-t border-sepia-line pt-4">
          <p className="mb-2 text-small text-sepia">Moves the book to the trash for 30 days.</p>
          <HoldToConfirm
            label="delete this book"
            onConfirm={async () => {
              await remove.mutateAsync();
              navigate("/library");
            }}
          />
        </div>
      </aside>
    </div>
  );
}
