// The creator's draft in the real viewer, so they can try it on their printed frame before publishing.
// Behind login (the studio's proxy and the store's owner check): no share links exist.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { toViewer } from "@/lib/experiences/schema";
import { getMyExperience } from "@/lib/experiences/store";
import { Viewer } from "../../../x/[code]/viewer";

export const metadata: Metadata = { title: "Try in AR · Storyglow", robots: { index: false, follow: false } };

export default function TryPage({ params }: PageProps<"/studio/[id]/try">) {
  return (
    <Suspense fallback={<main className="flex-1 bg-neutral-950" />}>
      <TryDraft params={params} />
    </Suspense>
  );
}

async function TryDraft({ params }: { params: Promise<{ id: string }> }) {
  const experience = await getMyExperience((await params).id);
  if (!experience) notFound();
  return <Viewer key={experience.version} experience={toViewer(experience.code, experience.draft)} />;
}
