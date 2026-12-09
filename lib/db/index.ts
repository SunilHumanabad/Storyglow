import "server-only";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set; see .env.example");

/** The app's one database client: a Turso URL when deployed, a `file:` path locally. */
export const db = drizzle(createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN }), { schema });
