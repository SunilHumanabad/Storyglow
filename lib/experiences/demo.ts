// Two hand-written demo experiences on a 150 × 100 mm (6 × 4 in) print: one with the QR code inside the photo's
// bottom-right corner, one with it beside the frame. Each has a printable test sheet at /print/<code>.
// The video fills the photo, so the text and the reveals sit around it, clear of the test sheet's 10 mm frame border.

import type { FrameSetup } from "./frame-setup";
import type { Experience } from "./types";

// shortcut: Blender's Big Buck Bunny stands in until the owner picks the demo video.
const PLACEHOLDER_VIDEO = "aqz-KE-bpKQ";

const GOLD = "#ffcf73";
const WHITE = "#ffffff";

export const demoExperiences: (Experience & { setup: FrameSetup })[] = [
  {
    code: "511F16RNHD",
    setup: { size: "15x10", orientation: "landscape", qr: "bottom-right" },
    frame: { photo: { w: 150, h: 100 }, qr: { x: 111, y: 61, size: 30 }, quiet: 5 },
    video: { youtubeId: PLACEHOLDER_VIDEO },
    texts: [
      { text: "Asha & Ravi", x: 75, y: -14, size: 10, color: GOLD, depth: 3, align: "center", rotation: 0 },
      { text: "June 2026", x: 75, y: 120, size: 7, color: WHITE, depth: 2, align: "center", rotation: 0 },
    ],
    // To the right of the frame.
    reveals: [{ trigger: { x: 166, y: 32, w: 36, h: 36 }, message: "Our first trip together: Goa, 2019" }],
  },
  {
    code: "CFJCQZRNNQ",
    setup: { size: "15x10", orientation: "landscape", qr: "beside" },
    frame: { photo: { w: 150, h: 100 }, qr: { x: 173, y: 35, size: 30 }, quiet: 5 },
    video: { youtubeId: PLACEHOLDER_VIDEO },
    texts: [
      { text: "Happy birthday, Mira", x: 75, y: -14, size: 9, color: GOLD, depth: 3, align: "center", rotation: 0 },
      { text: "with love, Dad", x: 150, y: 118, size: 6, color: WHITE, depth: 2, align: "right", rotation: 0 },
    ],
    // On the wall under the QR code.
    reveals: [{ trigger: { x: 170, y: 76, w: 36, h: 24 }, message: "Made for your 30th birthday" }],
  },
];
