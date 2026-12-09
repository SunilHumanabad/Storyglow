import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "../../lib/db";

/** Applies the real migrations to this test file's fresh database. */
export const migrateTestDb = () => migrate(db, { migrationsFolder: "drizzle" });
