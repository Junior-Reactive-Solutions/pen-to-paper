import { api, ApiError } from "../lib/http";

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
