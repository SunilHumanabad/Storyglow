import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";
import * as schema from "./db/schema";

/** Creator accounts: email and password, passwords stored as salted scrypt hashes (Better Auth's default). */
export const auth = betterAuth({
  appName: "Storyglow",
  // Only this app's own addresses: production, its Vercel previews, and local servers.
  baseURL: { allowedHosts: ["storyglow-zeta.vercel.app", "storyglow-*.vercel.app", "localhost:*"] },
  database: drizzleAdapter(db, { provider: "sqlite", schema }),
  emailAndPassword: { enabled: true }, // no email confirmation at sign-up, by the owner's choice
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
