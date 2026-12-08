import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listMyExperiences, type ExperienceStatus } from "@/lib/experiences/store";

export const metadata: Metadata = { title: "Your experiences · Storyglow" };

const STATUS: Record<ExperienceStatus, string> = {
  unpublished: "Not published",
  published: "Published",
  changed: "Changes not published",
};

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
          </div>
        </li>
      ))}
    </ul>
  );
}
