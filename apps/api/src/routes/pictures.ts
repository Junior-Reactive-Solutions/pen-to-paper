import { z, type OpenAPIHono } from "@hono/zod-openapi";
import { eq } from "drizzle-orm";
import { pictures, type Database } from "@ptp/db";
import { endpoint, HttpError, idParam } from "./common";

/** The picture's type from its first bytes. The name and declared type can lie; these cannot. */
export function pictureType(b: Uint8Array): string | null {
  const at = (i: number, ...v: number[]) => v.every((x, k) => b[i + k] === x);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  return null;
}

/** Must be registered after the studio's sign-in check, which guards the upload route. */
export function registerPictures(app: OpenAPIHono, db: Database) {
  endpoint(app, {
    method: "post",
    path: "/studio/pictures",
    summary: "Add a cover or poem background",
    description: "Send the PNG, JPEG or WebP file itself as the request body, up to 4 MB.",
    tag: "Studio",
    secured: true,
    status: 201,
    ok: z.object({ url: z.string() }),
    handler: async ({ c }) => {
      const bytes = Buffer.from(await c.req.arrayBuffer());
      const type = pictureType(bytes);
      if (!type) throw new HttpError(400, "That file is not a PNG, JPEG or WebP picture.");
      const [row] = await db
        .insert(pictures)
        .values({ authorId: c.get("authorId" as never) as string, type, bytes })
        .returning({ id: pictures.id });
      return { url: `/api/pictures/${row!.id}` };
    },
  });

  endpoint(app, {
    method: "get",
    path: "/pictures/:id",
    summary: "A picture the author uploaded",
    tag: "Reading Room",
    params: idParam,
    handler: async ({ params }) => {
      const [p] = await db.select().from(pictures).where(eq(pictures.id, params.id));
      if (!p) throw new HttpError(404, "Picture not found");
      return new Response(new Uint8Array(p.bytes), {
        headers: {
          "content-type": p.type,
          // A picture never changes: a new one gets a new address.
          "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable",
        },
      });
    },
  });
}
