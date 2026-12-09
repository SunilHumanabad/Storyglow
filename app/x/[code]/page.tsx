// The page a Storyglow QR code opens. Its address is printed on frames, so it must never change.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { findExperience } from "@/lib/experiences";
import { NotPublished } from "./not-published";
import { Viewer } from "./viewer";

export const metadata: Metadata = { title: "Storyglow", robots: { index: false, follow: false } };

export default function ExperiencePage({ params }: PageProps<"/x/[code]">) {
  return (
    <Suspense fallback={<main className="flex-1 bg-neutral-950" />}>
      <Experience params={params} />
    </Suspense>
  );
}

// Read on every request, so a creator's publish shows at once.
async function Experience({ params }: { params: Promise<{ code: string }> }) {
  const found = await findExperience((await params).code);
  if (!found) notFound();
  if (found.state === "unpublished") return <NotPublished />;
  return <Viewer key={found.experience.code} experience={found.experience} />; // the router reuses the page across codes
}
