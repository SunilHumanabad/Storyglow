// The page a Storyglow QR code opens. Its address is printed on frames, so it must never change.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { allCodes, findExperience } from "@/lib/experiences";
import { Viewer } from "./viewer";

export const metadata: Metadata = { title: "Storyglow", robots: { index: false, follow: false } };

export async function generateStaticParams() {
  return allCodes().map((code) => ({ code }));
}

export default async function ExperiencePage({ params }: PageProps<"/x/[code]">) {
  const experience = findExperience((await params).code);
  if (!experience) notFound();
  return <Viewer key={experience.code} experience={experience} />; // the router reuses the page across codes
}
