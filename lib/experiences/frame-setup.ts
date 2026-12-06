// The creator's frame setup, chosen from a few presets instead of a photo upload, and the geometry it gives.
// Printed frames depend on these numbers: changing one changes where saved experiences expect their QR code.

import type { FrameGeometry } from "../ar/frame";

/** Landscape sizes in mm (width ≥ height); portrait swaps them. */
export const PRINT_SIZES = {
  "15x10": { w: 150, h: 100, label: "15 × 10 cm (6 × 4 in)" },
  "18x13": { w: 180, h: 130, label: "18 × 13 cm (7 × 5 in)" },
  "25x20": { w: 250, h: 200, label: "25 × 20 cm (10 × 8 in)" },
  a4: { w: 297, h: 210, label: "A4 (29.7 × 21 cm)" },
  "20x20": { w: 200, h: 200, label: "20 × 20 cm (square)" },
} as const;

export const QR_POSITIONS = {
  "top-left": "On the photo, top-left corner",
  "top-right": "On the photo, top-right corner",
  "bottom-left": "On the photo, bottom-left corner",
  "bottom-right": "On the photo, bottom-right corner",
  mat: "On the mat, below the photo",
  beside: "Beside the frame, on the right",
} as const;

export type FrameSetup = {
  size: keyof typeof PRINT_SIZES;
  orientation: "landscape" | "portrait";
  qr: keyof typeof QR_POSITIONS;
};

const QR = 30; // mm: the symbol size measured in the M1 spike
const QUIET = 5; // mm of white margin around it
const INSET = 4 + QUIET; // from the photo's edge to the symbol, for a code on the photo
const BESIDE = 18 + QUIET; // from the photo's right edge: a 10 mm frame border plus an 8 mm gap
const BELOW = 5 + QUIET; // from the photo's bottom edge, on the mat

export function frameFromSetup({ size, orientation, qr }: FrameSetup): FrameGeometry {
  const { w: long, h: short } = PRINT_SIZES[size];
  const [w, h] = orientation === "landscape" ? [long, short] : [short, long];
  const [x, y] =
    qr === "beside"
      ? [w + BESIDE, (h - QR) / 2]
      : qr === "mat"
        ? [(w - QR) / 2, h + BELOW]
        : [qr.endsWith("left") ? INSET : w - QR - INSET, qr.startsWith("top") ? INSET : h - QR - INSET];
  return { photo: { w, h }, qr: { x, y, size: QR }, quiet: QUIET };
}
