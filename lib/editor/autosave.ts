// The editor's autosave. One save in flight at a time, each carrying the version it was based on. A failed save keeps
// the edits and retries; a refusal because the experience changed on another device pauses saving until the creator
// chooses which version to keep; a save the server refuses outright waits for the next edit. No edit is ever dropped.

import type { ExperienceBody } from "../experiences/schema";
import type { SaveResult } from "../experiences/store";

export type SaveStatus = "saved" | "saving" | "not-saved" | "conflict" | "refused";
export type SaverState = {
  status: SaveStatus;
  /** The other device's version, while saving is paused. */
  conflict: { version: number; draft: ExperienceBody } | null;
  /** The creator's own edits, kept to copy from after they loaded the other version, until the next save lands. */
  localCopy: ExperienceBody | null;
};

type Save = (draft: ExperienceBody, version: number) => Promise<SaveResult>;

export function createAutosaver(save: Save, initialVersion: number, onChange: (s: SaverState) => void, delays = { debounce: 800, retry: 4000 }) {
  let version = initialVersion;
  let latest: ExperienceBody | null = null; // the draft to save next
  let dirty = false;
  let paused = false;
  let inFlight: Promise<void> | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let state: SaverState = { status: "saved", conflict: null, localCopy: null };

  const set = (patch: Partial<SaverState>) => onChange((state = { ...state, ...patch }));
  const schedule = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      void run();
    }, ms);
  };

  async function run(): Promise<void> {
    if (inFlight || paused || !dirty || !latest) return;
    dirty = false;
    let retry = false;
    let refused = false;
    const sent = latest;
    set({ status: "saving" });
    inFlight = save(sent, version)
      .then(
        (r) => {
          if (r.ok) {
            version = r.version;
            if (state.localCopy) set({ localCopy: null });
          } else if (r.reason === "conflict") {
            paused = true;
            dirty = true;
            set({ conflict: { version: r.version, draft: r.draft } });
          } else refused = dirty = true; // invalid or not found: retrying the same draft can't help
        },
        () => {
          retry = dirty = true; // offline or a server error: keep the edit
        },
      )
      .finally(() => (inFlight = null));
    await inFlight;
    if (paused) set({ status: "conflict" });
    else if (refused && latest === sent) set({ status: "refused" });
    else if (dirty) {
      set({ status: "not-saved" });
      schedule(retry ? delays.retry : delays.debounce);
    } else set({ status: "saved" });
  }

  return {
    /** Every edit goes through here. */
    edit(draft: ExperienceBody) {
      latest = draft;
      dirty = true;
      if (paused) return;
      set({ status: "not-saved" });
      schedule(delays.debounce);
    },
    /** Waits until everything is saved. Resolves with the saved version, or null while a save is failing or paused. */
    async flush(): Promise<number | null> {
      clearTimeout(timer);
      timer = undefined;
      while (inFlight) await inFlight;
      await run();
      return dirty || paused ? null : version;
    },
    /** Ends a pause. "theirs" returns the other device's draft for the editor to show. */
    resolve(choice: "theirs" | "mine"): ExperienceBody | null {
      const { conflict } = state;
      if (!conflict) return null;
      version = conflict.version;
      paused = false;
      if (choice === "mine") {
        set({ conflict: null });
        void run();
        return null;
      }
      const mine = latest;
      latest = conflict.draft;
      dirty = false;
      set({ conflict: null, localCopy: mine, status: "saved" });
      return conflict.draft;
    },
  };
}
