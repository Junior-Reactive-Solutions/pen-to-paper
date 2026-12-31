import { z, type OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { storable } from "../util";

export const Row = z.record(z.string(), z.unknown()).meta({ id: "Record" });
export const Err = z.object({ error: z.string() }).meta({ id: "Error" });
export const idParam = z.object({ id: z.uuid() });

export class HttpError extends Error {
  constructor(
    public status: 400 | 401 | 402 | 403 | 404 | 409 | 429 | 502 | 503,
    message: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

type Infer<T> = T extends z.ZodType ? z.infer<T> : undefined;
type Method = "get" | "post" | "put" | "patch" | "delete";

export interface EndpointDef<P, Q, B> {
  method: Method;
  /** Hono style, e.g. "/studio/books/:id". */
  path: string;
  summary: string;
  description?: string;
  tag: "Studio" | "Reading Room" | "Account";
  secured?: boolean;
  params?: P;
  query?: Q;
  body?: B;
  status?: 200 | 201;
  ok?: z.ZodType;
  handler: (a: {
    c: Context;
    params: Infer<P>;
    query: Infer<Q>;
    body: Infer<B>;
  }) => Promise<unknown>;
}

function message(err: z.ZodError): string {
  return err.issues.map((i) => `${i.path.join(".") || "request"}: ${i.message}`).join("; ");
}

/**
 * Registers a route on the app and documents it in the OpenAPI spec from the same zod schemas,
 * so the docs cannot drift from what the route accepts.
 */
export function endpoint<
  P extends z.ZodType | undefined = undefined,
  Q extends z.ZodType | undefined = undefined,
  B extends z.ZodType | undefined = undefined,
>(app: OpenAPIHono, def: EndpointDef<P, Q, B>) {
  const status = def.status ?? 200;
  app.openAPIRegistry.registerPath({
    method: def.method,
    path: def.path.replace(/:(\w+)/g, "{$1}"),
    summary: def.summary,
    description: def.description,
    tags: [def.tag],
    request: {
      params: def.params as never,
      query: def.query as never,
      body: def.body
        ? { required: true, content: { "application/json": { schema: def.body as never } } }
        : undefined,
    },
    responses: {
      [status]: {
        description: "Success",
        content: { "application/json": { schema: def.ok ?? Row } },
      },
      400: { description: "Invalid input", content: { "application/json": { schema: Err } } },
      ...(def.secured
        ? {
            401: {
              description: "Sign in required",
              content: { "application/json": { schema: Err } },
            },
          }
        : {}),
      404: { description: "Not found", content: { "application/json": { schema: Err } } },
      ...(def.method === "patch"
        ? {
            409: {
              description: "Edited elsewhere",
              content: { "application/json": { schema: Err } },
            },
          }
        : {}),
    },
  });

  app[def.method](def.path, async (c) => {
    const params = def.params ? def.params.safeParse(storable(c.req.param())) : undefined;
    if (params && !params.success) throw new HttpError(400, message(params.error));
    const query = def.query ? def.query.safeParse(storable(c.req.query())) : undefined;
    if (query && !query.success) throw new HttpError(400, message(query.error));
    let body: unknown;
    if (def.body) {
      const raw = await c.req
        .json()
        .then(storable)
        .catch(() => undefined);
      const parsed = def.body.safeParse(raw);
      if (!parsed.success) throw new HttpError(400, message(parsed.error));
      body = parsed.data;
    }
    const out = await def.handler({
      c,
      params: params?.data as Infer<P>,
      query: query?.data as Infer<Q>,
      body: body as Infer<B>,
    });
    if (out instanceof Response) return out;
    return c.json(out as never, status);
  });
}
