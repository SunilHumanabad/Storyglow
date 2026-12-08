"use server";

import { publish, saveDraft, type SaveResult } from "@/lib/experiences/store";
import { checkYouTube, YOUTUBE_PROBLEMS } from "@/lib/youtube";

/** Saves the editor's whole draft, only if it is still at `version`. The store checks the owner and the body. */
export async function saveDraftAction(id: string, draft: unknown, version: number): Promise<SaveResult> {
  return saveDraft(id, draft, version);
}

/** Makes the saved draft what visitors see, only if it is still at `version`. */
export async function publishAction(id: string, version: number): Promise<SaveResult> {
  return publish(id, version);
}

/** Checks a new YouTube link for the frame panel; the editor then saves it with the draft. */
export async function checkVideoAction(link: string): Promise<{ youtubeId: string } | { error: string }> {
  const video = await checkYouTube(link);
  return video.ok ? { youtubeId: video.youtubeId } : { error: YOUTUBE_PROBLEMS[video.reason] };
}
