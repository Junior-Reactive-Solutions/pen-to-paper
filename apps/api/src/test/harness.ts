import { createDb, type Database } from "@ptp/db";
import { sql } from "drizzle-orm";
import { createApp } from "../app";
import { createAuth } from "../auth";
import { TEST_DATABASE_URL } from "./global-setup";

export const PASSWORD = "a-long-test-password-1";

export interface Harness {
  db: Database;
  app: ReturnType<typeof createApp>;
  /** Signs in as the seeded author and returns a fetch helper that sends the cookie. */
  author(): Promise<{ id: string; call: Caller }>;
  /** Registers a reader through the public sign-up and returns a signed-in caller. */
  reader(email?: string): Promise<{ id: string; call: Caller }>;
  anonymous: Caller;
  /** Empties every table (the author is recreated on the next author() call). */
  reset(): Promise<void>;
  close(): Promise<void>;
}

export type Caller = (
  path: string,
  init?: {
    method?: string;
    body?: unknown;
    /** Bytes sent as they are, instead of a JSON body. */
    raw?: Uint8Array;
    headers?: Record<string, string>;
  },
) => Promise<Response>;

function caller(app: Harness["app"], cookie?: string): Caller {
  return async (path, init = {}) =>
    app.request(`/api${path}`, {
      method: init.method ?? "GET",
      headers: {
        ...(init.body !== undefined ? { "content-type": "application/json" } : {}),
        ...(cookie ? { cookie } : {}),
        ...init.headers,
      },
      body: init.raw
        ? new Uint8Array(init.raw)
        : init.body !== undefined
          ? JSON.stringify(init.body)
          : undefined,
    });
}

export async function createHarness(extra: Partial<Parameters<typeof createApp>[0]> = {}) {
  const { db, client } = createDb(TEST_DATABASE_URL, { max: 5 });
  const wipe = () =>
    db.execute(
      sql`truncate "user", "books", "poems", "ideas", "likes", "revisions", "notes" restart identity cascade`,
    );
  await wipe();
  let signedIn: { id: string; call: Caller } | undefined;
  const secret = "test-secret-test-secret-test-secret-1234";
  const seedAuth = createAuth(db, { secret });
  const liveAuth = createAuth(db, { secret });
  const app = createApp({ db, auth: liveAuth, ...extra });

  const harness: Harness = {
    db,
    app,
    anonymous: caller(app),
    async reset() {
      await wipe();
      signedIn = undefined;
    },
    async author() {
      if (signedIn) return signedIn;
      const created = await seedAuth.api.signUpEmail({
        body: { email: "author@example.test", password: PASSWORD, name: "The Author" },
      });
      await db.execute(sql`update "user" set role = 'author' where id = ${created.user.id}`);
      const res = await app.request("/api/auth/sign-in/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "author@example.test", password: PASSWORD }),
      });
      const cookie = res.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
      signedIn = { id: created.user.id, call: caller(app, cookie) };
      return signedIn;
    },
    async reader(email = "reader@example.test") {
      const res = await app.request("/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password: PASSWORD, name: "A Reader" }),
      });
      if (!res.ok) throw new Error(`reader sign-up failed: ${res.status} ${await res.text()}`);
      const { user } = (await res.json()) as { user: { id: string } };
      const cookie = res.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
      return { id: user.id, call: caller(app, cookie) };
    },
    close: () => client.end(),
  };
  return harness;
}
