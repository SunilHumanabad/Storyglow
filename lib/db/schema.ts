// The database tables. SQLite: Turso when deployed, a local file in development and tests.

import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** One row per experience. Visitors see `published`; the creator edits `draft` until they publish it again. */
export const experiences = sqliteTable("experiences", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  /** The code printed in the QR address. Permanent: never changed or reused. */
  code: text("code").notNull().unique(),
  /** Null for the two demo frames, which no account owns. */
  ownerId: text("owner_id"),
  name: text("name").notNull(),
  draft: text("draft", { mode: "json" }).notNull(),
  published: text("published", { mode: "json" }),
  publishedAt: integer("published_at", { mode: "timestamp_ms" }),
  /** Bumped on every draft save, so a save based on an older draft is refused. */
  version: integer("version").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
