"use client";

// Changing the frame setup and the video after the experience exists. Both save with the draft and reach visitors
// only when the creator publishes.

import { useState } from "react";
import { settle, type Measure } from "@/lib/editor/geometry";
import { frameFromSetup, type FrameSetup } from "@/lib/experiences/frame-setup";
import type { ExperienceBody } from "@/lib/experiences/schema";
import type { ExperienceStatus } from "@/lib/experiences/store";
import { checkVideoAction } from "../actions";
import { FrameSetupFields } from "../../frame-setup-fields";
import type { useAutosave } from "./use-autosave";

type Props = { draft: ExperienceBody; status: ExperienceStatus; measure: Measure; onChange: ReturnType<typeof useAutosave>["setDraft"] };

export function FramePanel({ draft, status, measure, onChange }: Props) {
  const [link, setLink] = useState("");
  const [videoError, setVideoError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  function changeSetup(setup: FrameSetup) {
    const frame = frameFromSetup(setup);
    const fit = <T extends ExperienceBody["texts"][number] | ExperienceBody["reveals"][number]>(e: T) => settle(e, frame.photo, measure) as T;
    onChange({ ...draft, setup, frame, texts: draft.texts.map(fit), reveals: draft.reveals.map(fit) });
  }

  async function changeVideo() {
    setChecking(true);
    setVideoError(null);
    const result = await checkVideoAction(link);
    setChecking(false);
    if ("error" in result) return setVideoError(result.error);
    setLink("");
    onChange((latest) => ({ ...latest, video: { youtubeId: result.youtubeId } })); // edits made during the check stay
  }

  return (
    <div className="space-y-4">
      <h2 className="font-semibold">Frame and video</h2>
      {status !== "unpublished" && (
        <p className="rounded-lg bg-amber-500/15 p-3 text-sm text-amber-200">
          This experience is published. A new frame setup needs a new printed layout to match; the QR code&apos;s address stays the same.
        </p>
      )}
      <FrameSetupFields value={draft.setup} onChange={changeSetup} />
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Change the YouTube video</span>
        <input
          className="w-full rounded-lg border border-white/20 bg-neutral-900 px-3 py-2 text-white"
          inputMode="url"
          placeholder="Paste a new YouTube link"
          value={link}
          onChange={(e) => setLink(e.target.value)}
        />
      </label>
      {videoError && (
        <p role="alert" className="text-sm text-red-300">
          {videoError}
        </p>
      )}
      <button type="button" disabled={!link || checking} onClick={changeVideo} className="rounded-lg border border-white/30 px-3 py-2 text-sm disabled:opacity-50">
        {checking ? "Checking…" : "Use this video"}
      </button>
    </div>
  );
}
