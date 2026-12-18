import { randomBytes } from "node:crypto";
import type { Database } from "@ptp/db";
import type { AppDeps } from "./app";
import { createAuth } from "./auth";
import type { PaymentProvider } from "./billing/provider";
import { FlutterwaveProvider } from "./billing/flutterwave";
import { SimulatedProvider } from "./billing/simulated";

/**
 * Payments stay closed unless BILLING_ENABLED is "true". BILLING_PROVIDER names the aggregator;
 * "simulated" moves no money and is refused in production.
 */
export function paymentsFromEnv(
  env: NodeJS.ProcessEnv,
  production: boolean,
): PaymentProvider | null {
  if (env.BILLING_ENABLED !== "true") return null;
  const name = env.BILLING_PROVIDER ?? "simulated";
  if (name === "simulated") {
    if (production) {
      console.error(
        "BILLING_PROVIDER=simulated is not allowed in production; payments stay closed.",
      );
      return null;
    }
    return new SimulatedProvider(Number(env.BILLING_SIMULATED_DELAY_MS ?? 4000));
  }
  if (name === "flutterwave") {
    if (!env.FLUTTERWAVE_SECRET_KEY || !env.FLUTTERWAVE_WEBHOOK_HASH) {
      console.error(
        "Flutterwave needs FLUTTERWAVE_SECRET_KEY and FLUTTERWAVE_WEBHOOK_HASH; payments stay closed.",
      );
      return null;
    }
    return new FlutterwaveProvider(env.FLUTTERWAVE_SECRET_KEY, env.FLUTTERWAVE_WEBHOOK_HASH);
  }
  console.error(`No adapter for BILLING_PROVIDER=${name} yet; payments stay closed.`);
  return null;
}

/**
 * Builds the auth, upload and device settings from environment variables.
 * Anything missing in production is switched off rather than guessed, so the API still starts.
 */
export function settingsFromEnv(
  db: Database,
  env: NodeJS.ProcessEnv,
  { production, webOrigin }: { production: boolean; webOrigin?: string },
): Pick<AppDeps, "auth" | "cloudinary" | "deviceSecret" | "siteUrl" | "payments"> {
  let secret = env.BETTER_AUTH_SECRET;
  if (!secret && !production) {
    // Local convenience only: sessions last until the server restarts.
    secret = randomBytes(32).toString("hex");
    console.warn("BETTER_AUTH_SECRET is not set; using a temporary one for this run.");
  }
  if (!secret) console.error("BETTER_AUTH_SECRET is not set; studio sign-in is switched off.");

  const {
    CLOUDINARY_CLOUD_NAME: cloudName,
    CLOUDINARY_API_KEY: apiKey,
    CLOUDINARY_API_SECRET: apiSecret,
  } = env;

  return {
    auth: secret
      ? createAuth(db, { secret, baseURL: env.BETTER_AUTH_URL, webOrigin, production })
      : null,
    cloudinary: cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null,
    siteUrl: env.SITE_URL,
    payments: paymentsFromEnv(env, production),
    deviceSecret: env.DEVICE_SECRET ?? secret ?? "dev-device-secret",
  };
}
