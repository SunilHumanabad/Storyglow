import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listMyExperiences } from "@/lib/experiences/store";
import { PublishSaved } from "./publish-button";
import { STATUS } from "./status";

export const metadata: Metadata = { title: "Your experiences · Storyglow" };

export default function StudioPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 p-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Your experiences</h1>
        <Link href="/studio/new" className="rounded-lg bg-white px-4 py-3 font-semibold text-black">
          New experience
        </Link>
      </div>
      <Suspense fallback={<p className="text-neutral-300">Loading…</p>}>
        <ExperienceList />
      </Suspense>
    </main>
  );
}

async function ExperienceList() {
  const items = await listMyExperiences();
  if (!items.length) return <p className="text-neutral-300">No experiences yet. Start one for your first frame.</p>;
  return (
    <ul className="divide-y divide-white/10 rounded-lg border border-white/10">
      {items.map((e) => (
        <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="font-semibold">{e.name}</p>
            <p className="text-sm text-neutral-300">
              {STATUS[e.status]} · code {e.code}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <Link href={`/studio/${e.id}`} className="rounded-lg border border-white/30 px-3 py-2">
              Edit
            </Link>
            <Link href={`/studio/${e.id}/try`} className="rounded-lg border border-white/30 px-3 py-2">
              Try in AR
            </Link>
            <Link href={`/studio/${e.id}/print`} className="rounded-lg border border-white/30 px-3 py-2">
              QR code
            </Link>
            {e.status !== "published" && <PublishSaved id={e.id} version={e.version} />}
          </div>
        </li>
      ))}
    </ul>
  );
}
