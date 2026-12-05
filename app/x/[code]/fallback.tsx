import type { CameraProblem, Support } from "@/lib/ar/support";

export type FallbackReason = Exclude<Support, "ok"> | CameraProblem | "chosen";

const MESSAGES: Record<FallbackReason, string | null> = {
  chosen: null,
  "in-app": "This app's built-in browser can't use the camera. To see the video on the photo, open this page in Safari or Chrome.",
  insecure: "This browser can't show the video on the photo. Here it is as a normal video.",
  "no-camera-api": "This browser can't use the camera. Here is the video as a normal video.",
  "no-webgl": "This browser can't show 3D. Here is the video as a normal video.",
  refused:
    "Camera access was refused. To see the video on the photo, allow the camera for this site in your browser's settings, then reload the page.",
  "no-camera": "No camera was found on this device. Here is the video as a normal video.",
  busy: "The camera is being used by another app. Close that app and reload the page, or watch the video here.",
  failed: "The camera could not start. Here is the video as a normal video.",
};

// Starts with sound where the visitor's earlier tap allows it (Android); iPhones block that and show the play button.
// No YouTube controls, fullscreen button or annotations (owner's choice): tapping the video plays and pauses it.
export const youtubeEmbed = (youtubeId: string) =>
  `https://www.youtube-nocookie.com/embed/${youtubeId}?playsinline=1&rel=0&autoplay=1&controls=0&fs=0&iv_load_policy=3`;

/** The video in a normal player, for phones and browsers that cannot show it on the photo. */
export function Fallback({ reason, youtubeId }: { reason: FallbackReason; youtubeId: string }) {
  const message = MESSAGES[reason];
  return (
    <main data-fallback={reason} className="flex flex-1 flex-col items-center justify-center gap-4 bg-neutral-950 p-4 text-white">
      {message && <p className="max-w-md text-center leading-6">{message}</p>}
      <iframe
        className="aspect-video w-full max-w-3xl border-0"
        src={youtubeEmbed(youtubeId)}
        title="Video"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    </main>
  );
}
