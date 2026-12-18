import { describe, expect, it, vi } from "vitest";
import { FlutterwaveProvider } from "./flutterwave";

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const make = (fn: (url: string, init?: RequestInit) => Response) =>
  new FlutterwaveProvider("sk", "hash", vi.fn(async (u, i) => fn(String(u), i)) as never);

describe("Flutterwave", () => {
  it("starts a prompt on the right network and reports it pending", async () => {
    let sent: Record<string, unknown> = {};
    const p = make((url, init) => {
      expect(url).toContain("type=mobile_money_uganda");
      expect((init!.headers as Record<string, string>).authorization).toBe("Bearer sk");
      sent = JSON.parse(String(init!.body));
      return reply({ status: "success" });
    });
    const r = await p.collect({
      reference: "r1",
      amount: 5000,
      currency: "UGX",
      msisdn: "256772123456",
      network: "airtel",
      description: "x",
    });
    expect(r).toEqual({ state: "pending", providerRef: "r1" });
    expect(sent).toMatchObject({
      tx_ref: "r1",
      network: "AIRTEL",
      amount: 5000,
      phone_number: "256772123456",
    });
  });

  it("fails cleanly when Flutterwave refuses to start it", async () => {
    const r = await make(() => reply({ status: "error" }, 400)).collect({
      reference: "r1",
      amount: 1,
      currency: "UGX",
      msisdn: "1",
      network: "mtn",
      description: "x",
    });
    expect(r.state).toBe("failed");
  });

  it("settles from the verified transaction, with its amount", async () => {
    const p = make(() =>
      reply({
        status: "success",
        data: { status: "successful", tx_ref: "r1", amount: 5000, currency: "UGX" },
      }),
    );
    expect(await p.status("r1", "r1")).toMatchObject({ state: "successful", amount: 5000 });
  });

  it("never trusts a transaction for a different reference or currency", async () => {
    const other = make(() =>
      reply({ status: "success", data: { status: "successful", tx_ref: "OTHER", amount: 5000 } }),
    );
    expect((await other.status("r1", "r1")).state).toBe("pending");
    const usd = make(() =>
      reply({
        status: "success",
        data: { status: "successful", tx_ref: "r1", amount: 5000, currency: "USD" },
      }),
    );
    expect((await usd.status("r1", "r1")).state).toBe("failed");
  });

  it("reports a declined payment and treats an unknown one as still pending", async () => {
    expect(
      (
        await make(() =>
          reply({
            status: "success",
            data: { status: "failed", tx_ref: "r1", processor_response: "Declined" },
          }),
        ).status("r1", "r1")
      ).state,
    ).toBe("failed");
    expect((await make(() => reply({ status: "error" }, 404)).status("r1", "r1")).state).toBe(
      "pending",
    );
  });

  it("accepts a callback only with the secret hash", async () => {
    const p = make(() => reply({}));
    const body = JSON.stringify({ data: { status: "successful", tx_ref: "r1", amount: 5 } });
    expect(await p.readCallback(new Request("http://x", { method: "POST", body }))).toBeNull();
    expect(
      await p.readCallback(
        new Request("http://x", { method: "POST", body, headers: { "verif-hash": "nope" } }),
      ),
    ).toBeNull();
    expect(
      await p.readCallback(
        new Request("http://x", { method: "POST", body, headers: { "verif-hash": "hash" } }),
      ),
    ).toMatchObject({ state: "successful", reference: "r1" });
  });
});
