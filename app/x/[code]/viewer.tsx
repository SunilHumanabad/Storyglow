"use client";

// The viewer's screens: the camera explanation, then the AR stage, or the plain video when AR is not possible.

import { useEffect, useState, useSyncExternalStore } from "react";
import { arSupport, type Support } from "@/lib/ar/support";
import type { Experience } from "@/lib/experiences/types";
import { ArStage } from "./ar-stage";
import { Fallback, type FallbackReason } from "./fallback";

type Screen = { kind: "intro" } | { kind: "camera"; debug: boolean } | { kind: "fallback"; reason: FallbackReason };

let support: Support | undefined; // checked once: the WebGL check creates a context
const noSubscribe = () => () => {};
const getSupport = () => (support ??= arSupport());

export function Viewer({ experience }: { experience: Experience }) {
  const supported = useSyncExternalStore(noSubscribe, getSupport, () => null);
  const [screen, setScreen] = useState<Screen>({ kind: "intro" });

  // Leaving the page (another app, a locked phone, navigation) stops the camera: the stage's cleanup does it.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) setScreen((s) => (s.kind === "camera" ? { kind: "intro" } : s));
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, []);

  const youtubeId = experience.video.youtubeId;
  if (supported && supported !== "ok") return <Fallback reason={supported} youtubeId={youtubeId} />;
  if (screen.kind === "fallback") return <Fallback reason={screen.reason} youtubeId={youtubeId} />;
  if (screen.kind === "camera") {
    return (
      <ArStage experience={experience} debug={screen.debug} onFallback={(reason) => setScreen({ kind: "fallback", reason })} />
    );
  }
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-neutral-950 p-6 text-white">
      <div className="w-full max-w-sm space-y-4 text-center">
        <h1 className="text-xl font-semibold">This frame holds a memory</h1>
        <p className="leading-6 text-neutral-300">
          Point your phone at the photo to play its video on it. Storyglow needs your camera to find the photo; the camera
          image stays on your phone and is never uploaded.
        </p>
        <button
          className="w-full rounded-lg bg-white py-3 font-semibold text-black"
          onClick={() => setScreen({ kind: "camera", debug: new URLSearchParams(location.search).get("debug") === "1" })}
        >
          Start camera
        </button>
        <button
          className="w-full rounded-lg border border-white/40 py-3"
          onClick={() => setScreen({ kind: "fallback", reason: "chosen" })}
        >
          Watch without AR
        </button>
      </div>
    </main>
  );
}
