import { z } from "zod";

export const dbHealthSchema = z.object({
  ok: z.boolean(),
  latencyMs: z.number().nullable(),
  migrations: z.number().int().nullable(),
  error: z.string().optional(),
});

export const healthSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.literal("pen-to-paper-api"),
  version: z.string(),
  uptimeSeconds: z.number(),
  time: z.string(),
  db: dbHealthSchema,
});

export type DbHealth = z.infer<typeof dbHealthSchema>;
export type Health = z.infer<typeof healthSchema>;
