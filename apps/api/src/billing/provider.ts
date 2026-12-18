import type { Network } from "./phone";

export type PaymentState = "pending" | "successful" | "failed";

export interface CollectRequest {
  /** Our payment id, sent to the provider so its callback can be matched to the right row. */
  reference: string;
  amount: number;
  currency: string;
  msisdn: string;
  network: Network;
  description: string;
  /** The reader's own details, which the aggregator wants on its receipt. */
  email?: string;
  name?: string;
}

export interface ProviderResult {
  state: PaymentState;
  /** The provider's own id for the transaction. */
  providerRef?: string;
  reason?: string;
}

/**
 * Everything the app needs from a mobile money aggregator. Each aggregator gets one small adapter,
 * so changing provider never touches the routes, the paywall or the database.
 */
export interface PaymentProvider {
  readonly name: string;
  /** Sends the PIN prompt to the reader's phone. Usually answers "pending". */
  collect(req: CollectRequest): Promise<ProviderResult>;
  /** Asks the provider directly, for when a callback is late or lost. */
  status(providerRef: string, reference: string): Promise<ProviderResult>;
  /**
   * Checks a callback really came from the provider (signature or shared secret) and reads it.
   * Returns null for anything that cannot be verified.
   */
  readCallback(req: Request): Promise<(ProviderResult & { reference?: string }) | null>;
}
