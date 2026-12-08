// Creators' experiences. Every function here resolves the logged-in creator itself and only ever reads or changes that
// creator's own rows, so pages and Server Actions never pass an owner in.

import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session";
import { db } from "../db";
import { experiences } from "../db/schema";
import { generateCode } from "@/lib/experiences/codes";
import { frameFromSetup, type FrameSetup } from "./frame-setup";
import { experienceBodySchema, type ExperienceBody } from "./schema";

export type ExperienceStatus = "unpublished" | "published" | "changed";

export type MyExperience = {
  id: string;
  code: string;
  name: string;
  draft: ExperienceBody;
  /** What visitors see, or null before the first publish. */
  published: ExperienceBody | null;
  version: number;
  /** "changed": published, with draft edits visitors do not see yet. */
  status: ExperienceStatus;
  updatedAt: Date;
};

export type SaveResult =
  | { ok: true; version: number }
  | { ok: false; reason: "not-found" | "invalid" }
  | { ok: false; reason: "conflict"; version: number; draft: ExperienceBody };

type Row = typeof experiences.$inferSelect;

const toMine = (r: Row): MyExperience => ({
  id: r.id,
  code: r.code,
  name: r.name,
  draft: r.draft as ExperienceBody,
  published: r.published as ExperienceBody | null,
  version: r.version,
  status: !r.published ? "unpublished" : JSON.stringify(r.draft) === JSON.stringify(r.published) ? "published" : "changed",
  updatedAt: r.updatedAt,
});

const mine = (id: string, ownerId: string) => and(eq(experiences.id, id), eq(experiences.ownerId, ownerId));
const nameSchema = z.string().trim().min(1).max(60);

/** Starts an experience with no elements. The code is permanent from here on. Throws on invalid input. */
export async function createExperience(input: { name: string; setup: FrameSetup; youtubeId: string }): Promise<{ id: string; code: string }> {
  const user = await getCurrentUser();
  const name = nameSchema.parse(input.name);
  const draft = experienceBodySchema.parse({
    setup: input.setup,
    frame: frameFromSetup(input.setup),
    video: { youtubeId: input.youtubeId },
    texts: [],
    reveals: [],
  });
  for (let attempt = 0; ; attempt++) {
    try {
      const [row] = await db
        .insert(experiences)
        .values({ code: generateCode(), ownerId: user.id, name, draft })
        .returning({ id: experiences.id, code: experiences.code });
      return row;
    } catch (e) {
      // 50-bit codes almost never collide; when one does, draw another
      if (attempt < 4 && String((e as { cause?: unknown }).cause ?? e).includes("experiences.code")) continue;
      throw e;
    }
  }
}

export async function listMyExperiences(): Promise<MyExperience[]> {
  const user = await getCurrentUser();
  const rows = await db.select().from(experiences).where(eq(experiences.ownerId, user.id)).orderBy(desc(experiences.updatedAt));
  return rows.map(toMine);
}

export async function getMyExperience(id: string): Promise<MyExperience | null> {
  const user = await getCurrentUser();
  const [row] = await db.select().from(experiences).where(mine(id, user.id));
  return row ? toMine(row) : null;
}

/** Why a guarded update changed nothing: not this creator's experience, or a newer version than the one sent. */
async function refusal(id: string, ownerId: string, sent?: ExperienceBody): Promise<SaveResult> {
  const [row] = await db.select().from(experiences).where(mine(id, ownerId));
  if (!row) return { ok: false, reason: "not-found" };
  // A retry whose save already landed (its reply was lost) is not a conflict.
  if (sent && JSON.stringify(row.draft) === JSON.stringify(sent)) return { ok: true, version: row.version };
  return { ok: false, reason: "conflict", version: row.version, draft: row.draft as ExperienceBody };
}

/** Saves the whole draft, only if it is still at `version`. The geometry always comes from the setup. */
export async function saveDraft(id: string, body: unknown, version: number): Promise<SaveResult> {
  const user = await getCurrentUser();
  const parsed = experienceBodySchema.safeParse(body);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const draft = { ...parsed.data, frame: frameFromSetup(parsed.data.setup) };
  const [row] = await db
    .update(experiences)
    .set({ draft, version: version + 1, updatedAt: new Date() })
    .where(and(mine(id, user.id), eq(experiences.version, version)))
    .returning({ version: experiences.version });
  return row ? { ok: true, version: row.version } : refusal(id, user.id, draft);
}

/** Makes the draft what visitors see, only if the draft is still at `version` (what the editor showed). */
export async function publish(id: string, version: number): Promise<SaveResult> {
  const user = await getCurrentUser();
  const [row] = await db
    .update(experiences)
    .set({ published: sql`${experiences.draft}`, publishedAt: new Date() })
    .where(and(mine(id, user.id), eq(experiences.version, version)))
    .returning({ version: experiences.version });
  return row ? { ok: true, version: row.version } : refusal(id, user.id);
}
