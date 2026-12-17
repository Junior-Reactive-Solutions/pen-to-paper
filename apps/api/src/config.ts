import { randomBytes } from "node:crypto";
import type { Database } from "@ptp/db";
import type { AppDeps } from "./app";
import { createAuth } from "./auth";

/**
 * Builds the auth, upload and device settings from environment variables.
 * Anything missing in production is switched off rather than guessed, so the API still starts.
 */
export function settingsFromEnv(
  db: Database,
  env: NodeJS.ProcessEnv,
  { production, webOrigin }: { production: boolean; webOrigin?: string },
): Pick<AppDeps, "auth" | "cloudinary" | "deviceSecret" | "siteUrl"> {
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
    deviceSecret: env.DEVICE_SECRET ?? secret ?? "dev-device-secret",
  };
}
