import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createAutosaver, type SaverState } from "../../lib/editor/autosave";
import type { ExperienceBody } from "../../lib/experiences/schema";
import type { SaveResult } from "../../lib/experiences/store";

const body = (n: number) => ({ texts: [{ text: `v${n}` }] }) as unknown as ExperienceBody;
const delays = { debounce: 100, retry: 1000 };

/** A save the test resolves by hand, recording what each call sent. */
function fakeSave() {
  const calls: { draft: ExperienceBody; version: number; resolve: (r: SaveResult) => void; reject: (e: unknown) => void }[] = [];
  const save = vi.fn(
    (draft: ExperienceBody, version: number) => new Promise<SaveResult>((resolve, reject) => calls.push({ draft, version, resolve, reject })),
  );
  return { save, calls };
}

let states: SaverState[];
const last = () => states.at(-1)!;
beforeEach(() => {
  vi.useFakeTimers();
  states = [];
});
afterEach(() => vi.useRealTimers());
const settle = () => vi.advanceTimersByTimeAsync(0);

describe("autosave", () => {
  it("saves the latest of several quick edits once, after a pause", async () => {
    const { save, calls } = fakeSave();
    const saver = createAutosaver(save, 3, (s) => states.push(s), delays);
    saver.edit(body(1));
    saver.edit(body(2));
    await vi.advanceTimersByTimeAsync(100);
    expect(save).toHaveBeenCalledTimes(1);
    expect(calls[0]).toMatchObject({ draft: body(2), version: 3 });
    calls[0].resolve({ ok: true, version: 4 });
    await settle();
    expect(last().status).toBe("saved");
  });

  it("keeps one save in flight, and sends the next with the version the first returned", async () => {
    const { save, calls } = fakeSave();
    const saver = createAutosaver(save, 0, (s) => states.push(s), delays);
    saver.edit(body(1));
    await vi.advanceTimersByTimeAsync(100);
    saver.edit(body(2));
    await vi.advanceTimersByTimeAsync(500);
    expect(save).toHaveBeenCalledTimes(1);
    calls[0].resolve({ ok: true, version: 1 });
    await vi.advanceTimersByTimeAsync(100);
    expect(calls[1]).toMatchObject({ draft: body(2), version: 1 });
  });

  it("keeps an edit whose save failed and retries it", async () => {
    const { save, calls } = fakeSave();
    const saver = createAutosaver(save, 0, (s) => states.push(s), delays);
    saver.edit(body(1));
    await vi.advanceTimersByTimeAsync(100);
    calls[0].reject(new TypeError("offline"));
    await settle();
    expect(last().status).toBe("not-saved");
    await vi.advanceTimersByTimeAsync(1000);
    expect(calls[1]).toMatchObject({ draft: body(1), version: 0 });
    calls[1].resolve({ ok: true, version: 1 });
    await settle();
    expect(last().status).toBe("saved");
  });

  it("pauses on a change from another device until the creator keeps their version", async () => {
    const { save, calls } = fakeSave();
    const saver = createAutosaver(save, 2, (s) => states.push(s), delays);
    saver.edit(body(1));
    await vi.advanceTimersByTimeAsync(100);
    calls[0].resolve({ ok: false, reason: "conflict", version: 5, draft: body(9) });
    await settle();
    expect(last()).toMatchObject({ status: "conflict", conflict: { version: 5 } });
    saver.edit(body(2));
    await vi.advanceTimersByTimeAsync(5000);
    expect(save).toHaveBeenCalledTimes(1); // nothing overwrites the other device while paused
    saver.resolve("mine");
    await settle();
    expect(calls[1]).toMatchObject({ draft: body(2), version: 5 });
  });

  it("loads the other device's version and keeps the creator's edits to copy from", async () => {
    const { save, calls } = fakeSave();
    const saver = createAutosaver(save, 2, (s) => states.push(s), delays);
    saver.edit(body(1));
    await vi.advanceTimersByTimeAsync(100);
    calls[0].resolve({ ok: false, reason: "conflict", version: 5, draft: body(9) });
    await settle();
    expect(saver.resolve("theirs")).toEqual(body(9));
    expect(last()).toMatchObject({ status: "saved", conflict: null, localCopy: body(1) });
    saver.edit(body(10));
    await vi.advanceTimersByTimeAsync(100);
    expect(calls[1].version).toBe(5);
  });

  it("stops retrying a draft the server refuses outright, and saves the next edit", async () => {
    const { save, calls } = fakeSave();
    const saver = createAutosaver(save, 0, (s) => states.push(s), delays);
    saver.edit(body(1));
    await vi.advanceTimersByTimeAsync(100);
    calls[0].resolve({ ok: false, reason: "invalid" });
    await settle();
    expect(last().status).toBe("refused");
    await vi.advanceTimersByTimeAsync(5000);
    expect(save).toHaveBeenCalledTimes(1);
    saver.edit(body(2));
    await vi.advanceTimersByTimeAsync(100);
    expect(calls[1]).toMatchObject({ draft: body(2), version: 0 });
  });

  it("saves an edit made while a refused save was in flight", async () => {
    const { save, calls } = fakeSave();
    const saver = createAutosaver(save, 0, (s) => states.push(s), delays);
    saver.edit(body(1));
    await vi.advanceTimersByTimeAsync(100);
    saver.edit(body(2));
    calls[0].resolve({ ok: false, reason: "invalid" });
    await vi.advanceTimersByTimeAsync(100);
    expect(calls[1]).toMatchObject({ draft: body(2), version: 0 });
  });

  it("flush waits for the pending save and returns the saved version", async () => {
    const { save, calls } = fakeSave();
    const saver = createAutosaver(save, 0, (s) => states.push(s), delays);
    saver.edit(body(1));
    const flushed = saver.flush();
    await settle();
    calls[0].resolve({ ok: true, version: 1 });
    expect(await flushed).toBe(1);
  });
});
