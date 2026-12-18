import { z, type OpenAPIHono } from "@hono/zod-openapi";
import type { Context } from "hono";
import { and, eq, isNull } from "drizzle-orm";
import { books, entitlements, payments, user as users, type Database } from "@ptp/db";
import { cleanName } from "../util";
import type { Auth } from "../auth";
import { detectNetwork, normalizeUgPhone, phoneHint } from "../billing/phone";
import type { PaymentProvider, ProviderResult } from "../billing/provider";
import { endpoint, HttpError } from "./common";
import { limit } from "./public";

export interface SignedIn {
  id: string;
  email: string;
  name: string;
  role: "reader" | "author";
}

/** The signed-in account, of either kind, or null. */
export async function sessionUser(auth: Auth | null, c: Context): Promise<SignedIn | null> {
  if (!auth) return null;
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return null;
  const u = session.user as { id: string; email: string; name: string; role?: string };
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role === "author" ? "author" : "reader",
  };
}

/** True when this account may read every chapter of the book. */
export async function ownsBook(db: Database, user: SignedIn | null, bookId: string) {
  if (!user) return false;
  if (user.role === "author") return true;
  const [row] = await db
    .select({ id: entitlements.id })
    .from(entitlements)
    .where(and(eq(entitlements.userId, user.id), eq(entitlements.bookId, bookId)));
  return Boolean(row);
}

/**
 * Moves a pending payment to its final state, once. A late or repeated callback finds nothing
 * pending and changes nothing, so a reader is never granted twice or charged twice.
 */
export async function settle(
  db: Database,
  paymentId: string,
  result: ProviderResult & { amount?: number },
) {
  if (result.state === "pending") return;
  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(payments).where(eq(payments.id, paymentId));
    if (!current || current.status !== "pending") return;
    let state = result.state;
    let reason = result.reason ?? null;
    if (state === "successful" && result.amount !== undefined && result.amount !== current.amount) {
      state = "failed";
      reason = "The amount paid did not match the price.";
    }
    const [p] = await tx
      .update(payments)
      .set({
        status: state,
        failureReason: state === "failed" ? (reason ?? "The payment did not go through.") : null,
        confirmedAt: state === "successful" ? new Date() : null,
        providerRef: current.providerRef ?? result.providerRef ?? null,
        updatedAt: new Date(),
      })
      .where(and(eq(payments.id, paymentId), eq(payments.status, "pending")))
      .returning();
    if (p?.status === "successful")
      await tx
        .insert(entitlements)
        .values({ userId: p.userId, bookId: p.bookId, paymentId: p.id })
        .onConflictDoNothing();
  });
}

const checkoutBody = z.object({
  bookId: z.uuid(),
  phone: z.string().trim().min(9).max(20),
  network: z.enum(["mtn", "airtel"]).optional(),
});

const view = (p: typeof payments.$inferSelect) => ({
  id: p.id,
  bookId: p.bookId,
  status: p.status,
  amount: p.amount,
  currency: p.currency,
  network: p.network,
  phoneHint: p.phoneHint,
  reason: p.failureReason,
});

export function registerAccount(
  app: OpenAPIHono,
  { db, auth, provider }: { db: Database; auth: Auth | null; provider: PaymentProvider | null },
) {
  const need = async (c: Context) => {
    if (!auth) throw new HttpError(503, "Sign-in is not set up on this server yet.");
    const user = await sessionUser(auth, c);
    if (!user) throw new HttpError(401, "Please sign in.");
    return user;
  };

  endpoint(app, {
    method: "get",
    path: "/account/me",
    summary: "Who is signed in, reader or author",
    tag: "Account",
    secured: true,
    handler: async ({ c }) => need(c),
  });

  endpoint(app, {
    method: "patch",
    path: "/account/me",
    summary: "Update your own details",
    description:
      "Only the display name can change here. Email and role are never changed by this route; the password has its own sign-in route.",
    tag: "Account",
    secured: true,
    body: z.object({ name: z.string().max(200) }).strict(),
    handler: async ({ c, body }) => {
      const user = await need(c);
      limit(`profile:${user.id}`, 20);
      const name = cleanName(body.name);
      if (name.length < 2) throw new HttpError(400, "Please enter a name of at least 2 letters.");
      await db.update(users).set({ name, updatedAt: new Date() }).where(eq(users.id, user.id));
      return { ...user, name };
    },
  });

  endpoint(app, {
    method: "get",
    path: "/account/library",
    summary: "Books this reader has unlocked",
    tag: "Account",
    secured: true,
    handler: async ({ c }) => {
      const user = await need(c);
      return db
        .select({ bookId: entitlements.bookId, since: entitlements.createdAt })
        .from(entitlements)
        .where(eq(entitlements.userId, user.id));
    },
  });

  endpoint(app, {
    method: "post",
    path: "/billing/checkout",
    summary: "Pay for a book with mobile money",
    description:
      "Sends a PIN prompt to the reader's MTN or Airtel phone through the payment aggregator. The answer is usually `pending`; poll the payment until it settles. The book unlocks only when the server has confirmed the payment.",
    tag: "Account",
    secured: true,
    status: 201,
    body: checkoutBody,
    handler: async ({ c, body }) => {
      if (!provider) throw new HttpError(503, "Payments are not open yet.");
      const user = await need(c);
      limit(`checkout:${user.id}`, 5);
      const [book] = await db
        .select({
          id: books.id,
          title: books.title,
          price: books.priceCents,
          currency: books.currency,
        })
        .from(books)
        .where(
          and(
            eq(books.id, body.bookId),
            isNull(books.deletedAt),
            eq(books.status, "published"),
            eq(books.visibility, "public"),
          ),
        );
      if (!book) throw new HttpError(404, "Book not found");
      if (!book.price) throw new HttpError(400, "This book is free to read.");
      if (await ownsBook(db, user, book.id))
        throw new HttpError(409, "You can already read this book.", { owned: true });
      const msisdn = normalizeUgPhone(body.phone);
      if (!msisdn) throw new HttpError(400, "Enter a Uganda mobile number, like 0772 123456.");
      const network = body.network ?? detectNetwork(msisdn);
      if (!network) throw new HttpError(400, "Choose MTN or Airtel for this number.");

      const [payment] = await db
        .insert(payments)
        .values({
          userId: user.id,
          bookId: book.id,
          amount: book.price,
          currency: book.currency ?? "UGX",
          network,
          phoneHint: phoneHint(msisdn),
          provider: provider.name,
        })
        .returning();
      try {
        const result = await provider.collect({
          reference: payment!.id,
          amount: payment!.amount,
          currency: payment!.currency,
          msisdn,
          network,
          description: `Pen to Paper: ${book.title}`.slice(0, 60),
          email: user.email,
          name: user.name,
        });
        if (result.providerRef)
          await db
            .update(payments)
            .set({ providerRef: result.providerRef })
            .where(eq(payments.id, payment!.id));
        await settle(db, payment!.id, result);
      } catch {
        await settle(db, payment!.id, {
          state: "failed",
          reason: "The payment service did not answer. Nothing was charged.",
        });
        throw new HttpError(502, "The payment service did not answer. Nothing was charged.");
      }
      const [fresh] = await db.select().from(payments).where(eq(payments.id, payment!.id));
      return view(fresh!);
    },
  });

  endpoint(app, {
    method: "get",
    path: "/billing/payments/:id",
    summary: "Where a payment stands",
    description:
      "While a payment is pending this also asks the aggregator directly, so a lost callback never leaves a reader waiting.",
    tag: "Account",
    secured: true,
    params: z.object({ id: z.uuid() }),
    handler: async ({ c, params }) => {
      const user = await need(c);
      const [p] = await db
        .select()
        .from(payments)
        .where(and(eq(payments.id, params.id), eq(payments.userId, user.id)));
      if (!p) throw new HttpError(404, "Payment not found");
      if (p.status === "pending" && p.providerRef && provider?.name === p.provider) {
        try {
          await settle(db, p.id, await provider.status(p.providerRef, p.id));
        } catch {
          // The aggregator is slow to answer; the next poll or its callback will settle it.
        }
        const [fresh] = await db.select().from(payments).where(eq(payments.id, p.id));
        return view(fresh!);
      }
      return view(p);
    },
  });

  // The aggregator's callback. Not in the docs: it is for the provider, not for people.
  app.post("/billing/callback", async (c) => {
    if (!provider) return c.json({ error: "Payments are not open yet." }, 503);
    const result = await provider.readCallback(c.req.raw);
    if (!result) return c.json({ error: "Not recognised." }, 401);
    const isId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const where =
      result.reference && isId.test(result.reference)
        ? eq(payments.id, result.reference)
        : result.providerRef
          ? and(eq(payments.provider, provider.name), eq(payments.providerRef, result.providerRef))
          : undefined;
    if (!where) return c.json({ received: true }, 200);
    const [p] = await db.select({ id: payments.id }).from(payments).where(where);
    if (p) {
      // Trust, but check: ask the provider for the final word before granting anything.
      const ref = result.providerRef;
      const confirmed = ref ? await provider.status(ref, p.id).catch(() => result) : result;
      await settle(db, p.id, confirmed);
    }
    return c.json({ received: true }, 200);
  });
}
