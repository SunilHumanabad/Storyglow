import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMyExperience } from "@/lib/experiences/store";
import { SceneEditor } from "./editor/scene-editor";

export const metadata: Metadata = { title: "Edit experience · Storyglow" };

export default function EditorPage({ params }: PageProps<"/studio/[id]">) {
  return (
    <Suspense fallback={<p className="p-4 text-neutral-300">Loading…</p>}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  const experience = await getMyExperience((await params).id);
  if (!experience) notFound(); // also another creator's experience
  const { id, code, name, draft, version, status } = experience;
  return <SceneEditor key={id} id={id} code={code} name={name} draft={draft} version={version} status={status} />;
}
