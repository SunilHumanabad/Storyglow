"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createAutosaver, type SaverState } from "@/lib/editor/autosave";
import type { ExperienceBody } from "@/lib/experiences/schema";
import { saveDraftAction } from "../actions";

/** The draft being edited, saved as the creator works (see lib/editor/autosave). */
export function useAutosave(id: string, initial: { draft: ExperienceBody; version: number }) {
  const [draft, setShown] = useState(initial.draft);
  const [state, setState] = useState<SaverState>({ status: "saved", conflict: null, localCopy: null });
  const [saver] = useState(() => createAutosaver((d, v) => saveDraftAction(id, d, v), initial.version, setState));
  // Leaving the editor (or Next hiding it) sends a pending save now instead of dropping it.
  useEffect(() => () => void saver.flush(), [saver]);
  const shown = useRef(initial.draft); // the latest draft, for edits that finish after an await

  /** Takes the next draft, or a change to apply to the latest one. */
  const setDraft = useCallback(
    (next: ExperienceBody | ((latest: ExperienceBody) => ExperienceBody)) => {
      shown.current = typeof next === "function" ? next(shown.current) : next;
      setShown(shown.current);
      saver.edit(shown.current);
    },
    [saver],
  );
  const resolveConflict = useCallback(
    (choice: "theirs" | "mine") => {
      const theirs = saver.resolve(choice);
      if (theirs) setShown((shown.current = theirs));
    },
    [saver],
  );
  return { draft, setDraft, ...state, resolveConflict, flush: saver.flush };
}
