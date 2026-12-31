import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { cleanName } from "./util";
import { account, rateLimit, session, user, verification, type Database } from "@ptp/db";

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
      schema: { user, session, account, verification, rateLimit },
    }),
    secret: opts.secret,
    baseURL: opts.baseURL,
    basePath: "/api/auth",
    trustedOrigins: opts.webOrigin ? [opts.webOrigin] : [],
    emailAndPassword: {
      enabled: true,
      disableSignUp: opts.allowSignUp === false,
      minPasswordLength: 10,
      maxPasswordLength: 128,
    },
    // Slow down guessing. Sign-in is the narrowest gate. Counted in the database, because
    // every running copy of the API has its own memory and would allow the full number again.
    rateLimit: {
      // On the live site only: tests and local work sign in many times a minute.
      enabled: opts.production ?? false,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 6 },
        "/sign-up/email": { window: 3600, max: 10 },
        "/change-password": { window: 600, max: 5 },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (u) => ({
            data: {
              ...u,
              name: cleanName(String(u.name ?? "")) || "Reader",
              email: String(u.email).trim().toLowerCase(),
            },
          }),
        },
      },
    },
    user: {
      additionalFields: {
        // Never accepted from a sign-up form: everyone who registers is a reader.
        role: { type: "string", required: false, defaultValue: "reader", input: false },
      },
    },
    session: { expiresIn: 60 * 60 * 24 * 14, updateAge: 60 * 60 * 24 },
    advanced: {
      useSecureCookies: opts.production ?? false,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
