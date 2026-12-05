// Can this browser run the AR viewer? Checked before asking for the camera; after the camera prompt, the camera's
// own error says what went wrong.

export type Support = "ok" | "in-app" | "insecure" | "no-camera-api" | "no-webgl";
export type CameraProblem = "refused" | "no-camera" | "busy" | "failed";

// Built-in browsers of apps that block the camera: Instagram, Facebook, TikTok, LINE and WeChat.
const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|\bLine\/|MicroMessenger/i;

export function arSupport(w: Pick<Window, "isSecureContext" | "navigator" | "document"> = window): Support {
  if (IN_APP.test(w.navigator.userAgent)) return "in-app";
  if (!w.isSecureContext) return "insecure";
  if (!w.navigator.mediaDevices?.getUserMedia) return "no-camera-api";
  if (!w.document.createElement("canvas").getContext("webgl2")) return "no-webgl"; // three.js needs WebGL 2
  return "ok";
}

/** What went wrong, from the error `getUserMedia` rejected with. */
export function cameraProblem(error: unknown): CameraProblem {
  switch ((error as Error | null)?.name) {
    case "NotAllowedError":
      return "refused";
    case "NotFoundError":
      return "no-camera";
    case "NotReadableError":
      return "busy";
    default:
      return "failed";
  }
}
