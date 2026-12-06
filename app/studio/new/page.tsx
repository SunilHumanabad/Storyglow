import type { Metadata } from "next";
import { NewExperienceForm } from "./form";

export const metadata: Metadata = { title: "New experience · Storyglow" };

export default function NewExperiencePage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 space-y-4 p-4">
      <h1 className="text-xl font-semibold">New experience</h1>
      <p className="text-neutral-300">Describe your frame and pick the video. You can change both later.</p>
      <NewExperienceForm />
    </main>
  );
}
