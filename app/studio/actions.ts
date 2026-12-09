"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { FrameSetup } from "@/lib/experiences/frame-setup";
import { createExperience } from "@/lib/experiences/store";
import { checkYouTube, YOUTUBE_PROBLEMS } from "@/lib/youtube";

export type NewExperienceState = { error: string | null };

/** Creates an experience from the new-experience form, then opens it in the editor. */
export async function createExperienceAction(_: NewExperienceState, form: FormData): Promise<NewExperienceState> {
  const video = await checkYouTube(String(form.get("youtube") ?? ""));
  if (!video.ok) return { error: YOUTUBE_PROBLEMS[video.reason] };
  const setup = { size: form.get("size"), orientation: form.get("orientation"), qr: form.get("qr") } as FrameSetup; // checked by the store
  let id: string;
  try {
    ({ id } = await createExperience({ name: String(form.get("name") ?? ""), setup, youtubeId: video.youtubeId }));
  } catch (e) {
    if (e instanceof z.ZodError) return { error: "Give the experience a name of up to 60 characters, and pick a frame from the lists." };
    throw e; // includes the redirect to login for a visitor without a session
  }
  redirect(`/studio/${id}`);
}
