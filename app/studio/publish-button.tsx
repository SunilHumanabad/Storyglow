"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { publishAction } from "./[id]/actions";

/** Publishes the draft as last saved, from the list of experiences. */
export function PublishSaved({ id, version }: { id: string; version: number }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const publish = () =>
    startTransition(async () => {
      setError(null);
      const result = await publishAction(id, version).catch(() => null);
      if (!result?.ok)
        setError(result?.reason === "conflict" ? "Not published: it changed since this list loaded. Try again." : "Not published. Try again.");
      router.refresh(); // the new status, or the latest version to publish
    });

  return (
    <>
      <button type="button" disabled={pending} onClick={publish} className="rounded-lg border border-white/30 px-3 py-2 disabled:opacity-50">
        {pending ? "Publishing…" : "Publish saved draft"}
      </button>
      {error && (
        <p role="alert" className="w-full text-red-300">
          {error}
        </p>
      )}
    </>
  );
}
