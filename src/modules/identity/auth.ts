import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous } from "better-auth/plugins/anonymous";
import { db, schema } from "@/lib/db";
import { env } from "@/lib/env";

/**
 * Better Auth with anonymous users (PRD 7.3). Every guest becomes a `user` row with
 * `isAnonymous = true` and an HttpOnly session cookie; debates are stored against
 * that user. Sign-in methods (Google, magic link) arrive in slice 4, with the
 * `onLinkAccount` hook that moves a guest's debates to the new account.
 */
function createAuth() {
  const { BETTER_AUTH_SECRET, BETTER_AUTH_URL } = env();
  return betterAuth({
    secret: BETTER_AUTH_SECRET,
    baseURL: BETTER_AUTH_URL,
    database: drizzleAdapter(db(), {
      provider: "pg",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days
      updateAge: 60 * 60 * 24, // refresh daily
    },
    advanced: {
      useSecureCookies: process.env.NODE_ENV === "production",
    },
    // nextCookies must stay last so cookies set by server-side calls reach the browser.
    plugins: [anonymous(), nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;
let instance: Auth | undefined;

export function auth(): Auth {
  instance ??= createAuth();
  return instance;
}
