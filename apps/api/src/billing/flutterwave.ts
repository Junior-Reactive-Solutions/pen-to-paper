import { timingSafeEqual } from "node:crypto";
import type { CollectRequest, PaymentProvider, ProviderResult } from "./provider";

const BASE = "https://api.flutterwave.com/v3";

type Fetch = typeof fetch;
type Settled = ProviderResult & { amount?: number; reference?: string };

interface FlwTx {
  status?: string;
  tx_ref?: string;
  flw_ref?: string;
  amount?: number;
  currency?: string;
  processor_response?: string;
}

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/**
 * Flutterwave mobile money for Uganda (MTN and Airtel). Our payment id is the transaction
 * reference, so every later question ("did it land?") is asked by that one id. Nothing is
 * believed from the browser or from a callback alone: the final word always comes from asking
 * Flutterwave for the transaction and checking its status and amount.
 */
export class FlutterwaveProvider implements PaymentProvider {
  readonly name = "flutterwave";

  constructor(
    private secretKey: string,
    /** The secret hash set on the webhook in the Flutterwave dashboard. */
    private webhookHash: string,
    private http: Fetch = fetch,
  ) {}

  private async call(path: string, init?: RequestInit) {
    const res = await this.http(`${BASE}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${this.secretKey}`,
        "content-type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      status?: string;
      message?: string;
      data?: unknown;
    };
    return { ok: res.ok, json };
  }

  private read(tx: FlwTx | undefined): Settled {
    const reference = tx?.tx_ref;
    if (tx?.status === "successful")
      return { state: "successful", providerRef: reference, reference, amount: tx.amount };
    if (tx?.status === "failed" || tx?.status === "cancelled")
      return {
        state: "failed",
        providerRef: reference,
        reference,
        reason: tx.processor_response || "The payment was not approved on the phone.",
      };
    return { state: "pending", providerRef: reference, reference };
  }

  async collect(req: CollectRequest): Promise<ProviderResult> {
    const { ok, json } = await this.call("/charges?type=mobile_money_uganda", {
      method: "POST",
      body: JSON.stringify({
        tx_ref: req.reference,
        amount: req.amount,
        currency: req.currency,
        phone_number: req.msisdn,
        network: req.network === "mtn" ? "MTN" : "AIRTEL",
        email: req.email ?? "reader@pentopaper.invalid",
        fullname: req.name ?? "Reader",
      }),
    });
    if (!ok || json.status !== "success")
      return {
        state: "failed",
        providerRef: req.reference,
        reason: "The payment could not be started.",
      };
    return { state: "pending", providerRef: req.reference };
  }

  async status(_providerRef: string, reference: string): Promise<Settled> {
    const { ok, json } = await this.call(
      `/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
    );
    // Not found yet is not a failure: the prompt may still be on its way.
    if (!ok || json.status !== "success") return { state: "pending", providerRef: reference };
    const tx = json.data as FlwTx;
    if (tx.tx_ref !== reference) return { state: "pending", providerRef: reference };
    const out = this.read(tx);
    if (out.state === "successful" && tx.currency && tx.currency !== "UGX")
      return { state: "failed", providerRef: reference, reason: "The currency did not match." };
    return out;
  }

  async readCallback(req: Request): Promise<Settled | null> {
    const hash = req.headers.get("verif-hash");
    if (!hash || !this.webhookHash || !same(hash, this.webhookHash)) return null;
    const body = (await req.json().catch(() => null)) as { data?: FlwTx } | null;
    const tx = body?.data;
    if (!tx?.tx_ref) return null;
    return this.read(tx);
  }
}
