import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { account, session, user, verification, type Database } from "@ptp/db";

export interface AuthOptions {
  secret: string;
  baseURL?: string;
  webOrigin?: string;
  /** Only the seed script and tests turn this on. The live API never allows sign-up. */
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
      disableSignUp: !opts.allowSignUp,
      minPasswordLength: 10,
    },
    session: { expiresIn: 60 * 60 * 24 * 30 },
    advanced: { useSecureCookies: opts.production ?? false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
