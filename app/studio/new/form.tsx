"use client";

import { startTransition, useActionState } from "react";
import { createExperienceAction, type NewExperienceState } from "../actions";
import { FrameSetupFields } from "../frame-setup-fields";

const field = "w-full rounded-lg border border-white/20 bg-neutral-900 px-3 py-3 text-white";

export function NewExperienceForm() {
  const [state, action, pending] = useActionState<NewExperienceState, FormData>(createExperienceAction, { error: null });
  return (
    <form
      action={action}
      // Submitting here keeps what was typed after an error: React clears a form whose `action` finishes.
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(() => action(new FormData(e.currentTarget)));
      }}
      className="space-y-4"
    >
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">Name (only you see it)</span>
        <input name="name" required maxLength={60} placeholder="Our wedding" className={field} />
      </label>
      <FrameSetupFields />
      <label className="block space-y-1">
        <span className="text-sm text-neutral-300">YouTube link</span>
        <input name="youtube" required inputMode="url" placeholder="https://youtu.be/…" className={field} />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-300">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="w-full rounded-lg bg-white py-3 font-semibold text-black disabled:opacity-60">
        {pending ? "Checking the video…" : "Create and open the editor"}
      </button>
    </form>
  );
}
