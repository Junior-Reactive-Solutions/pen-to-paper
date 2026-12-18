import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { account, session, user, verification, type Database } from "@ptp/db";

export interface AuthOptions {
  secret: string;
  baseURL?: string;
  webOrigin?: string;
  /** Readers may register by default. Set false to close registration. */
  allowSignUp?: boolean;
  production?: boolean;
}

export function createAuth(db: Database, opts: AuthOptions) {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
    secret: opts.secret,
    baseURL: opts.baseURL,
    basePath: "/api/auth",
    trustedOrigins: opts.webOrigin ? [opts.webOrigin] : [],
    emailAndPassword: {
      enabled: true,
      disableSignUp: opts.allowSignUp === false,
      minPasswordLength: 10,
    },
    user: {
      additionalFields: {
        // Never accepted from a sign-up form: everyone who registers is a reader.
        role: { type: "string", required: false, defaultValue: "reader", input: false },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 30 },
    advanced: { useSecureCookies: opts.production ?? false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
