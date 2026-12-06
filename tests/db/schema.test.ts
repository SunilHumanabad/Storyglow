import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "../../lib/db";
import { experiences } from "../../lib/db/schema";
import { migrateTestDb } from "./migrate";

beforeAll(migrateTestDb);

describe("database schema", () => {
  it("applies the migrations to an empty database", async () => {
    expect(await db.select().from(experiences)).toBeInstanceOf(Array);
  });

  it("refuses a second experience with the same code", async () => {
    await db.insert(experiences).values({ code: "AAAAAAAAAA", name: "first", draft: {} });
    await expect(db.insert(experiences).values({ code: "AAAAAAAAAA", name: "second", draft: {} })).rejects.toThrow();
  });

  it("starts an experience unowned and unpublished at version 0", async () => {
    await db.insert(experiences).values({ code: "BBBBBBBBBB", name: "new", draft: { texts: [] } });
    const [row] = await db.select().from(experiences).where(eq(experiences.code, "BBBBBBBBBB"));
    expect(row.ownerId).toBeNull();
    expect(row.published).toBeNull();
    expect(row.version).toBe(0);
    expect(row.draft).toEqual({ texts: [] });
  });
});
