import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import * as schema from "./db/schema";

/** Creator accounts: email and password, passwords stored as salted scrypt hashes (Better Auth's default). */
// This app's own addresses only: production, this deployment's own Vercel addresses, and local servers off Vercel.
// Never a storyglow-* wildcard: anyone can name a Vercel project that, and every host here is a trusted origin.
const hosts = ["storyglow-zeta.vercel.app", process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].filter((h): h is string => !!h);

export const auth = betterAuth({
  appName: "Storyglow",
  baseURL: { allowedHosts: process.env.VERCEL ? hosts : [...hosts, "localhost:*"] },
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: { enabled: true }, // no email confirmation at sign-up, by the owner's choice
  advanced: { disableOriginCheck: false }, // Better Auth skips origin checks under tests by default; check them everywhere
  rateLimit: {
    enabled: true, // also outside production, so the limits are what tests and development exercise
    storage: "database", // serverless instances share no memory
    // Counted per client address. Forms post to the auth route, never `auth.api` from a Server Action, which is not limited.
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
    },
  },
  plugins: [nextCookies()], // lets the sign-out Server Action clear the session cookie; must stay last
});
