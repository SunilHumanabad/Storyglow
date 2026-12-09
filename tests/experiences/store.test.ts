import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "../../lib/db";
import { experiences } from "../../lib/db/schema";
import { findExperience } from "../../lib/experiences";
import { demoExperiences } from "../../lib/experiences/demo";
import { frameFromSetup } from "../../lib/experiences/frame-setup";
import type { ExperienceBody } from "../../lib/experiences/schema";
import { createExperience, getMyExperience, listMyExperiences, publish, saveDraft } from "../../lib/experiences/store";
import { migrateTestDb } from "../db/migrate";

// Who is logged in, and codes to hand out before random ones: the store reads both through these modules.
const state = vi.hoisted(() => ({ user: { id: "creator-a", name: "A", email: "a@example.com" }, codes: [] as string[] }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/lib/experiences/codes", async (actual) => {
  const codes = await actual<typeof import("../../lib/experiences/codes")>();
  return { ...codes, generateCode: () => state.codes.shift() ?? codes.generateCode() };
});

const A = { id: "creator-a", name: "A", email: "a@example.com" };
const B = { id: "creator-b", name: "B", email: "b@example.com" };
const as = (user: typeof A) => (state.user = user);
const setup = { size: "15x10", orientation: "landscape", qr: "bottom-right" } as const;
const newExperience = () => createExperience({ name: "Our wedding", setup, youtubeId: "aqz-KE-bpKQ" });
const withText = (body: ExperienceBody, text = "Hello"): ExperienceBody => ({
  ...body,
  texts: [{ text, x: 75, y: -14, size: 10, color: "#ffffff", depth: 3, align: "center", rotation: 0 }],
});
const row = async (id: string) => (await db.select().from(experiences).where(eq(experiences.id, id)))[0];

beforeAll(migrateTestDb);

describe("experience store", () => {
  it("creates an experience with a permanent code, the setup's geometry and no elements", async () => {
    as(A);
    const { id, code } = await newExperience();
    const mine = (await getMyExperience(id))!;
    expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{10}$/);
    expect(mine.draft.frame).toEqual(demoExperiences[0].frame);
    expect(mine.draft.texts).toEqual([]);
    expect(mine.status).toBe("unpublished");
    expect(mine.version).toBe(0);
  });

  it("retries with a new code when a generated code is already taken", async () => {
    as(A);
    const first = await newExperience();
    state.codes.push(first.code);
    const second = await newExperience();
    expect(second.code).not.toBe(first.code);
  });

  it("Covers AE3: another creator's experience is not found, and stays unchanged", async () => {
    as(A);
    const { id } = await newExperience();
    const before = await row(id);
    as(B);
    expect(await getMyExperience(id)).toBeNull();
    expect(await saveDraft(id, withText(before.draft as ExperienceBody), 0)).toEqual({ ok: false, reason: "not-found" });
    expect(await publish(id, 0)).toEqual({ ok: false, reason: "not-found" });
    expect((await listMyExperiences()).map((e) => e.id)).not.toContain(id);
    expect(await row(id)).toEqual(before);
  });

  it("Covers AE4: refuses a save based on an older version, and returns the current one", async () => {
    as(A);
    const { id } = await newExperience();
    const { draft } = (await getMyExperience(id))!;
    expect(await saveDraft(id, withText(draft, "phone"), 0)).toEqual({ ok: true, version: 1 });
    const stale = await saveDraft(id, withText(draft, "laptop"), 0);
    expect(stale).toMatchObject({ ok: false, reason: "conflict", version: 1 });
    expect((await getMyExperience(id))!.draft.texts[0].text).toBe("phone");
  });

  it("counts a retried save that already landed as saved", async () => {
    as(A);
    const { id } = await newExperience();
    const edited = withText((await getMyExperience(id))!.draft);
    await saveDraft(id, edited, 0);
    expect(await saveDraft(id, edited, 0)).toEqual({ ok: true, version: 1 });
  });

  it("refuses an invalid body and keeps the geometry its setup gives", async () => {
    as(A);
    const { id } = await newExperience();
    const { draft } = (await getMyExperience(id))!;
    expect(await saveDraft(id, { ...draft, code: "511F16RNHD" }, 0)).toEqual({ ok: false, reason: "invalid" });
    await saveDraft(id, { ...draft, frame: { ...draft.frame, qr: { x: 0, y: 0, size: 30 } } }, 0);
    expect((await getMyExperience(id))!.draft.frame).toEqual(demoExperiences[0].frame);
  });

  it("refuses to publish a version that is not the latest draft", async () => {
    as(A);
    const { id } = await newExperience();
    await saveDraft(id, withText((await getMyExperience(id))!.draft), 0);
    expect(await publish(id, 0)).toMatchObject({ ok: false, reason: "conflict", version: 1 });
    expect((await row(id)).published).toBeNull();
  });

  it("Covers AE1: visitors keep seeing the published version until the creator publishes again", async () => {
    as(A);
    const { id, code } = await newExperience();
    const { draft } = (await getMyExperience(id))!;
    expect(await findExperience(code)).toEqual({ state: "unpublished" });

    await saveDraft(id, withText(draft, "first"), 0);
    expect(await publish(id, 1)).toEqual({ ok: true, version: 1 });
    await saveDraft(id, withText(draft, "second"), 1);
    const seen = await findExperience(code.toLowerCase());
    expect(seen?.state === "published" && seen.experience.texts[0].text).toBe("first");
    expect((await getMyExperience(id))!.status).toBe("changed");

    await publish(id, 2);
    const after = await findExperience(code);
    expect(after?.state === "published" && after.experience.texts[0].text).toBe("second");
    expect((await getMyExperience(id))!.status).toBe("published");
  });

  it("Covers AE2: the same code serves a new frame setup once it is published", async () => {
    as(A);
    const { id, code } = await newExperience();
    const { draft } = (await getMyExperience(id))!;
    await publish(id, 0);
    const moved = { size: "18x13", orientation: "portrait", qr: "beside" } as const;
    await saveDraft(id, { ...draft, setup: moved }, 0);
    expect((await getMyExperience(id))!.published?.setup).toEqual(setup); // the draft's setup waits for publish
    await publish(id, 1);
    const seen = await findExperience(code);
    expect(seen?.state === "published" && seen.experience.frame).toEqual(frameFromSetup(moved));
  });

  it("finds nothing for an unknown or malformed code", async () => {
    expect(await findExperience("ZZZZZZZZZZ")).toBeNull();
    expect(await findExperience("not a code")).toBeNull();
  });

  it("lists only the logged-in creator's experiences", async () => {
    as(B);
    const { id } = await newExperience();
    expect((await listMyExperiences()).map((e) => e.id)).toEqual([id]); // B created no other experience
    as(A);
    expect((await listMyExperiences()).map((e) => e.id)).not.toContain(id);
  });
});

describe("demo frames", () => {
  it.each(demoExperiences.map((d) => [d.code, d] as const))("%s is published, unowned and matches demo.ts", async (code, demo) => {
    const [r] = await db.select().from(experiences).where(eq(experiences.code, code));
    const body = { ...demo, code: undefined }; // toEqual skips undefined: everything but the code
    expect(r.ownerId).toBeNull();
    expect(r.published).toEqual(body);
    expect(r.draft).toEqual(body);
    const seen = await findExperience(code);
    expect(seen).toEqual({ state: "published", experience: { code, frame: demo.frame, video: demo.video, texts: demo.texts, reveals: demo.reveals } });
  });

  it("is never rewritten by running the migrations again", async () => {
    const [code] = demoExperiences.map((d) => d.code);
    await db.update(experiences).set({ name: "edited by hand" }).where(eq(experiences.code, code));
    await migrateTestDb();
    expect((await db.select().from(experiences).where(eq(experiences.code, code)))[0].name).toBe("edited by hand");
    const demos = (await db.select().from(experiences)).filter((r) => r.id.startsWith("demo-"));
    expect(demos).toHaveLength(2);
  });
});
