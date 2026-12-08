"use client";

import { useCallback, useEffect, useState } from "react";
import { createAutosaver, type SaverState } from "@/lib/editor/autosave";
import type { ExperienceBody } from "@/lib/experiences/schema";
import { saveDraftAction } from "../actions";

/** The draft being edited, saved as the creator works (see lib/editor/autosave). */
export function useAutosave(id: string, initial: { draft: ExperienceBody; version: number }) {
  const [draft, setShown] = useState(initial.draft);
  const [state, setState] = useState<SaverState>({ status: "saved", conflict: null, localCopy: null });
  const [saver] = useState(() => createAutosaver((d, v) => saveDraftAction(id, d, v), initial.version, setState));
  useEffect(() => () => saver.dispose(), [saver]);

  const setDraft = useCallback(
    (next: ExperienceBody) => {
      setShown(next);
      saver.edit(next);
    },
    [saver],
  );
  const resolveConflict = useCallback(
    (choice: "theirs" | "mine") => {
      const shown = saver.resolve(choice);
      if (shown) setShown(shown);
    },
    [saver],
  );
  return { draft, setDraft, ...state, resolveConflict, flush: saver.flush };
}
