import { randomUUID } from "node:crypto";
import type { CollectRequest, PaymentProvider, ProviderResult } from "./provider";

/**
 * A stand-in aggregator for local work and tests. No money moves. The prompt "arrives" and is
 * answered after `delayMs`. Numbers ending in 0 decline, so the failure path can be tried too.
 * Refused in production by the config.
 */
export class SimulatedProvider implements PaymentProvider {
  readonly name = "simulated";
  private started = new Map<string, { at: number; decline: boolean }>();

  constructor(private delayMs = 4000) {}

  async collect(req: CollectRequest): Promise<ProviderResult> {
    const providerRef = `sim_${randomUUID()}`;
    this.started.set(providerRef, { at: Date.now(), decline: req.msisdn.endsWith("0") });
    return { state: "pending", providerRef };
  }

  async status(providerRef: string): Promise<ProviderResult> {
    const s = this.started.get(providerRef);
    if (!s) return { state: "failed", providerRef, reason: "Unknown transaction" };
    if (Date.now() - s.at < this.delayMs) return { state: "pending", providerRef };
    return s.decline
      ? { state: "failed", providerRef, reason: "The payment was declined on the phone." }
      : { state: "successful", providerRef };
  }

  async readCallback(): Promise<null> {
    return null; // the simulator never calls back; status checks settle it
  }
}
