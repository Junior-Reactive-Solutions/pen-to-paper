import { z } from "@hono/zod-openapi";

/** Pictures come from the site itself or the two hosts the page's security policy allows. */
const picture = z
  .string()
  .max(1000)
  .regex(
    /^(\/api\/pictures\/[0-9a-f-]{36}$|https:\/\/(images\.unsplash\.com|res\.cloudinary\.com)\/)/,
    "That picture address is not allowed.",
  );
const name = z.string().max(30);
const percent = z.number().min(0).max(100);

/** How a novel's cover looks. Anything else sent along is dropped. */
export const coverStyle = z.object({
  kind: z.enum(["cloth", "image"]).optional(),
  cloth: name.optional(),
  ornament: name.optional(),
  url: picture.optional(),
  titled: z.boolean().optional(),
});

/** How a poem's page looks. The web app fills in whatever is missing. */
export const aesthetic = z.object({
  background: z
    .object({
      kind: z.enum(["preset", "image"]).optional(),
      preset: name.optional(),
      url: picture.optional(),
      average: name.optional(),
      blur: z.number().min(0).max(12).optional(),
      focal: z.object({ x: percent, y: percent }).optional(),
    })
    .optional(),
  overlay: z
    .object({ color: z.enum(["ink", "paper"]), opacity: z.number().min(0).max(1) })
    .optional(),
  ornament: name.optional(),
  template: name.optional(),
  font: name.optional(),
  align: name.optional(),
  dropCap: z.boolean().optional(),
});
