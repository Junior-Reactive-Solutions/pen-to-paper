import { api, ApiError } from "../lib/http";

interface Signed {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}

const LONGEST = 1600;
const MAX_SENT = 4 * 1024 * 1024;

/**
 * Makes the picture a sensible size for a cover, and leaves behind anything hidden in the file, such
 * as where a photo was taken. Where the browser cannot, the file goes as it is.
 */
async function shrink(file: File): Promise<Blob> {
  try {
    const im = await createImageBitmap(file);
    const s = Math.min(1, LONGEST / Math.max(im.width, im.height));
    const c = document.createElement("canvas");
    c.width = Math.round(im.width * s);
    c.height = Math.round(im.height * s);
    const g = c.getContext("2d")!;
    // JPEG has no see-through parts; they would turn black.
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, 0, 0, c.width, c.height);
    im.close();
    const out = await new Promise<Blob | null>((done) => c.toBlob(done, "image/jpeg", 0.9));
    return out ?? file;
  } catch {
    return file;
  }
}

/** Keeps the picture with the site itself. Used when no outside image host is set up. */
async function keepHere(file: File): Promise<string> {
  const picture = await shrink(file);
  if (picture.size > MAX_SENT) throw new Error("That picture is too large. Choose a smaller one.");
  return (await api<{ url: string }>("/studio/pictures", { method: "POST", file: picture })).url;
}

/** Stores a picture and returns its address. Rejects with a plain message. */
export async function uploadCover(file: File): Promise<string> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type))
    throw new Error("Choose a PNG, JPEG or WebP picture.");
  if (file.size > 8 * 1024 * 1024)
    throw new Error("That picture is over 8 MB. Choose a smaller one.");
  let signed: Signed;
  try {
    signed = await api<Signed>("/studio/uploads/sign", { method: "POST" });
  } catch (e) {
    if (e instanceof ApiError && e.status === 503) return keepHere(file);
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
