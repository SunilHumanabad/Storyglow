import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd()); // .env.local in development; Vercel sets the variables when deployed

const url = process.env.DATABASE_URL!;
const authToken = process.env.DATABASE_AUTH_TOKEN;
const files = { schema: "./lib/db/schema.ts", out: "./drizzle" };

// Turso needs its auth token; a local SQLite file has none. Both write the same SQLite migrations.
export default defineConfig(
  authToken ? { ...files, dialect: "turso", dbCredentials: { url, authToken } } : { ...files, dialect: "sqlite", dbCredentials: { url } },
);
