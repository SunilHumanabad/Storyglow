import "server-only";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { experiences } from "../db/schema";
import { normalizeCode } from "./codes";
import type { ExperienceBody } from "./schema";
import type { Experience } from "./types";

export type Lookup = { state: "published"; experience: Experience } | { state: "unpublished" } | null;

/**
 * What visitors see at /x/<code>, read fresh on every request: the published experience, "unpublished" for a code that
 * exists but was never published, or null for any other code. Letter case is ignored.
 */
export async function findExperience(code: string): Promise<Lookup> {
  const canonical = normalizeCode(code);
  if (!canonical) return null;
  const [row] = await db
    .select({ code: experiences.code, published: experiences.published })
    .from(experiences)
    .where(eq(experiences.code, canonical));
  if (!row) return null;
  if (!row.published) return { state: "unpublished" };
  const { frame, video, texts, reveals } = row.published as ExperienceBody; // not the setup: the viewer needs only its geometry
  return { state: "published", experience: { code: row.code, frame, video, texts, reveals } };
}
