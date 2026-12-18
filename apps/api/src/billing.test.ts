import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { payments } from "@ptp/db";
import type { PaymentProvider, ProviderResult } from "./billing/provider";
import { SimulatedProvider } from "./billing/simulated";
import { settle } from "./routes/account";
import { createHarness, type Caller, type Harness } from "./test/harness";

let h: Harness;
let author: Caller;
beforeAll(async () => {
  h = await createHarness({ payments: new SimulatedProvider(0) });
});
beforeEach(async () => {
  await h.reset();
  author = (await h.author()).call;
});
afterAll(() => h.close());

const json = async (r: Response) => (await r.json()) as Record<string, any>;

/** A priced, published novel: chapter one is a free preview, chapter two is paid. */
async function pricedBook(price = 2000) {
  const book = await json(
    await author("/studio/books", { method: "POST", body: { title: "The Salt Road" } }),
  );
  await author(`/studio/books/${book.id}`, {
    method: "PATCH",
    body: { status: "published", visibility: "public", priceCents: price, currency: "UGX" },
  });
  const free = await json(
    await author(`/studio/books/${book.id}/sections`, { method: "POST", body: { title: "One" } }),
  );
  const paid = await json(
    await author(`/studio/books/${book.id}/sections`, { method: "POST", body: { title: "Two" } }),
  );
  await author(`/studio/sections/${free.id}`, {
    method: "PATCH",
    body: { version: 1, status: "published", contentText: "Free words." },
  });
  await author(`/studio/sections/${paid.id}`, {
    method: "PATCH",
    body: { version: 1, status: "published", isFreePreview: false, contentText: "Paid words." },
  });
  return { book, free, paid };
}

const chapter = (call: Caller, slug: string, id: string) =>
  call(`/public/books/${slug}/chapters/${id}`);

describe("the paywall", () => {
  it("keeps the free preview open and locks the rest", async () => {
    const { book, free, paid } = await pricedBook();
    expect((await chapter(h.anonymous, book.slug, free.id)).status).toBe(200);
    const locked = await chapter(h.anonymous, book.slug, paid.id);
    expect(locked.status).toBe(402);
    expect(await locked.json()).toMatchObject({ priceCents: 2000, currency: "UGX" });
    const detail = await json(await h.anonymous(`/public/books/${book.slug}`));
    expect(detail.owned).toBe(false);
    expect(detail.chapters.map((c: any) => c.locked)).toEqual([false, true]);
  });

  it("lets the author read everything", async () => {
    const { book, paid } = await pricedBook();
    expect((await chapter(author, book.slug, paid.id)).status).toBe(200);
  });

  it("leaves every chapter free when payments are closed", async () => {
    const closed = await createHarness();
    try {
      const call = (await closed.author()).call;
      const b = await json(await call("/studio/books", { method: "POST", body: { title: "X" } }));
      await call(`/studio/books/${b.id}`, {
        method: "PATCH",
        body: { status: "published", visibility: "public", priceCents: 2000, currency: "UGX" },
      });
      const s = await json(
        await call(`/studio/books/${b.id}/sections`, { method: "POST", body: { title: "A" } }),
      );
      await call(`/studio/sections/${s.id}`, {
        method: "PATCH",
        body: { version: 1, status: "published", isFreePreview: false },
      });
      expect((await chapter(closed.anonymous, b.slug, s.id)).status).toBe(200);
      expect((await json(await closed.anonymous(`/public/books/${b.slug}`))).priceCents).toBeNull();
    } finally {
      await closed.close();
    }
  });
});

describe("mobile money checkout", () => {
  it("unlocks the book only after the server confirms the payment", async () => {
    const { book, paid } = await pricedBook();
    const reader = await h.reader();
    const started = await reader.call("/billing/checkout", {
      method: "POST",
      body: { bookId: book.id, phone: "0772 123456" },
    });
    expect(started.status).toBe(201);
    const p = await json(started);
    expect(p).toMatchObject({ status: "pending", network: "mtn", phoneHint: "•••• 3456" });
    expect((await chapter(reader.call, book.slug, paid.id)).status).toBe(402);

    const settled = await json(await reader.call(`/billing/payments/${p.id}`));
    expect(settled.status).toBe("successful");
    expect((await chapter(reader.call, book.slug, paid.id)).status).toBe(200);
    expect(await json(await reader.call("/account/library"))).toHaveLength(1);
  });

  it("records a declined payment and keeps the book locked", async () => {
    const { book, paid } = await pricedBook();
    const reader = await h.reader();
    const p = await json(
      await reader.call("/billing/checkout", {
        method: "POST",
        body: { bookId: book.id, phone: "0702 123450" },
      }),
    );
    expect(p.network).toBe("airtel");
    const settled = await json(await reader.call(`/billing/payments/${p.id}`));
    expect(settled.status).toBe("failed");
    expect(settled.reason).toMatch(/declined/);
    expect((await chapter(reader.call, book.slug, paid.id)).status).toBe(402);
  });

  it("refuses a bad number, a free book, a second purchase and other readers' payments", async () => {
    const { book } = await pricedBook();
    const reader = await h.reader();
    const bad = await reader.call("/billing/checkout", {
      method: "POST",
      body: { bookId: book.id, phone: "0412 123456" },
    });
    expect(bad.status).toBe(400);

    const p = await json(
      await reader.call("/billing/checkout", {
        method: "POST",
        body: { bookId: book.id, phone: "0772 123456" },
      }),
    );
    const other = await h.reader("other@example.test");
    expect((await other.call(`/billing/payments/${p.id}`)).status).toBe(404);
    await reader.call(`/billing/payments/${p.id}`);
    const again = await reader.call("/billing/checkout", {
      method: "POST",
      body: { bookId: book.id, phone: "0772 123456" },
    });
    expect(again.status).toBe(409);

    const freeBook = await json(
      await author("/studio/books", { method: "POST", body: { title: "Free" } }),
    );
    await author(`/studio/books/${freeBook.id}`, {
      method: "PATCH",
      body: { status: "published", visibility: "public" },
    });
    const free = await reader.call("/billing/checkout", {
      method: "POST",
      body: { bookId: freeBook.id, phone: "0772 123456" },
    });
    expect(free.status).toBe(400);
  });

  it("needs a signed-in reader", async () => {
    const { book } = await pricedBook();
    const res = await h.anonymous("/billing/checkout", {
      method: "POST",
      body: { bookId: book.id, phone: "0772 123456" },
    });
    expect(res.status).toBe(401);
  });
});

describe("settling a payment", () => {
  it("happens once, and refuses a wrong amount", async () => {
    const { book } = await pricedBook();
    const reader = await h.reader();
    const p = await json(
      await reader.call("/billing/checkout", {
        method: "POST",
        body: { bookId: book.id, phone: "0772 123456" },
      }),
    );
    const ok: ProviderResult & { amount: number } = { state: "successful", amount: 1 };
    await settle(h.db, p.id, ok);
    const [row] = await h.db.select().from(payments).where(eq(payments.id, p.id));
    expect(row!.status).toBe("failed");
    expect(row!.failureReason).toMatch(/amount/);
    // A later "successful" callback for the same payment changes nothing.
    await settle(h.db, p.id, { state: "successful", amount: 2000 });
    const [again] = await h.db.select().from(payments).where(eq(payments.id, p.id));
    expect(again!.status).toBe("failed");
  });

  it("only acts on callbacks the provider can vouch for", async () => {
    const trusting: PaymentProvider = {
      name: "test",
      collect: async () => ({ state: "pending", providerRef: "t1" }),
      status: async () => ({ state: "successful", providerRef: "t1" }),
      readCallback: async (req) =>
        req.headers.get("x-signature") === "good"
          ? { state: "successful", providerRef: "t1" }
          : null,
    };
    const other = await createHarness({ payments: trusting });
    try {
      const forged = await other.app.request("/api/billing/callback", {
        method: "POST",
        body: "{}",
        headers: { "x-signature": "bad" },
      });
      expect(forged.status).toBe(401);
    } finally {
      await other.close();
    }
  });
});
