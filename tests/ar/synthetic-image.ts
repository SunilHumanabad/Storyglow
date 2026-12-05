// Renders a framed photo through a known plane-to-image homography, for edge-snapping tests.
// Each pixel is supersampled so edges land at sub-pixel positions, like a real camera image.

import type { Image } from "../../lib/ar/edges";
import type { FrameGeometry } from "../../lib/ar/frame";
import { apply, invert, type Mat3 } from "../../lib/ar/homography";

export type Look = {
  border: number; // frame border width around the photo, mm
  photo: (x: number, y: number) => number; // grey level inside the photo at plane (x, y)
  frame: number; // grey level of the frame border
  wall: number; // grey level outside the frame
};

export const defaultLook: Look = {
  border: 10,
  photo: (_x, y) => 210 - y * 0.9, // light at the top, darker towards the bottom
  frame: 46,
  wall: 110,
};

export function render(H: Mat3, w: number, h: number, frame: FrameGeometry, look: Look = defaultLook, ss = 3): Image {
  const G = invert(H); // image px -> plane mm
  const { photo, qr, quiet } = frame;
  const data = new Uint8ClampedArray(w * h * 4);
  const grey = (X: number, Y: number) => {
    const inQrBox = X >= qr.x - quiet && X <= qr.x + qr.size + quiet && Y >= qr.y - quiet && Y <= qr.y + qr.size + quiet;
    if (inQrBox) return 255;
    if (X >= 0 && X <= photo.w && Y >= 0 && Y <= photo.h) return look.photo(X, Y);
    const b = look.border;
    if (X >= -b && X <= photo.w + b && Y >= -b && Y <= photo.h + b) return look.frame;
    return look.wall;
  };
  for (let v = 0; v < h; v++) {
    for (let u = 0; u < w; u++) {
      let sum = 0;
      for (let j = 0; j < ss; j++) {
        for (let i = 0; i < ss; i++) {
          const q = apply(G, { x: u + (i + 0.5) / ss, y: v + (j + 0.5) / ss });
          sum += grey(q.x, q.y);
        }
      }
      const g = sum / (ss * ss);
      const k = (v * w + u) * 4;
      data[k] = data[k + 1] = data[k + 2] = g;
      data[k + 3] = 255;
    }
  }
  return { w, h, data };
}
