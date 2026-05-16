/**
 * Better Auth server-side instance factory.
 * Called per-request from the auth API route; result is module-level cached
 * (safe in Cloudflare Workers where the isolate persists across requests).
 */
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "@/db/schema";

// Use BetterAuthOptions so the cache type is stable regardless of which
// social providers are configured at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _auth: ReturnType<typeof betterAuth<any>> | undefined;

export function getAuth(db: D1Database) {
  if (_auth) return _auth;

  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  const options: BetterAuthOptions = {
    database: drizzleAdapter(drizzle(db), {
      provider: "sqlite",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    emailAndPassword: {
      enabled: true,
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["google"],
        requireLocalEmailVerified: false,
      },
    },
  };

  if (googleClientId && googleClientSecret) {
    options.socialProviders = {
      google: { clientId: googleClientId, clientSecret: googleClientSecret },
    };
  }

  _auth = betterAuth(options);
  return _auth;
}
