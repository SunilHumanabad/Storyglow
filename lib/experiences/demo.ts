// Two hand-written demo experiences on a 150 × 100 mm (6 × 4 in) print: one with the QR code inside the photo's
// bottom-right corner, one with it beside the frame. Each has a printable test sheet at /print/<code>.

import type { Experience } from "./types";

// shortcut: Blender's Big Buck Bunny stands in until the owner picks the demo video.
const PLACEHOLDER_VIDEO = "aqz-KE-bpKQ";

const GOLD = "#ffcf73";
const WHITE = "#ffffff";

export const demoExperiences: Experience[] = [
  {
    code: "511F16RNHD",
    frame: { photo: { w: 150, h: 100 }, qr: { x: 111, y: 61, size: 30 }, quiet: 5 },
    // 16:9 in the top-left, clear of the QR code.
    video: { youtubeId: PLACEHOLDER_VIDEO, rect: { x: 4, y: 4, w: 96, h: 54 } },
    texts: [
      { text: "Asha & Ravi", x: 75, y: -8, size: 10, color: GOLD, depth: 3, align: "center", rotation: 0 },
      { text: "June 2026", x: 6, y: 90, size: 7, color: WHITE, depth: 2, align: "left", rotation: -4 },
    ],
    reveals: [{ trigger: { x: 108, y: 8, w: 36, h: 36 }, message: "Our first trip together: Goa, 2019" }],
  },
  {
    code: "CFJCQZRNNQ",
    frame: { photo: { w: 150, h: 100 }, qr: { x: 173, y: 35, size: 30 }, quiet: 5 },
    // 16:9 across the photo's full width, centred: the default when the QR code is off the photo.
    video: { youtubeId: PLACEHOLDER_VIDEO, rect: { x: 0, y: (100 - 150 * (9 / 16)) / 2, w: 150, h: 150 * (9 / 16) } },
    texts: [
      { text: "Happy birthday, Mira", x: 75, y: -8, size: 9, color: GOLD, depth: 3, align: "center", rotation: 0 },
      { text: "with love, Dad", x: 150, y: 108, size: 6, color: WHITE, depth: 2, align: "right", rotation: 0 },
    ],
    // On the wall under the QR code: the video fills the photo.
    reveals: [{ trigger: { x: 170, y: 76, w: 36, h: 24 }, message: "Made for your 30th birthday" }],
  },
];
